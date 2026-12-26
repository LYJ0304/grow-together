import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { loadAuthModule } from './auth-loader.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const { outputText } = ts.transpileModule(
  readFileSync(
    new URL('../src/lib/features/schedule/scheduleApi.ts', import.meta.url),
    'utf8',
  ),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
);
const module = { exports: {} };
const clientModule = { exports: {} };
const clientSource = ts.transpileModule(
  readFileSync(new URL('../src/lib/api/client.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText;
vm.runInNewContext(clientSource, {
  exports: clientModule.exports,
  Headers,
  require: (name) => {
    assert.equal(name, './http');
    return {
      http: () =>
        assert.fail('Schedule requests must use the authenticated session'),
    };
  },
});
vm.runInNewContext(outputText, {
  module,
  exports: module.exports,
  require: (name) => {
    assert.equal(name, '../../api/client');
    return clientModule.exports;
  },
});
const { createScheduleApi } = module.exports;
assert.equal(
  typeof createScheduleApi,
  'function',
  'Schedule API must accept an authenticated session',
);

const input = {
  planName: '산책',
  content: '아이와 함께 산책',
  scheduledDate: '2026-10-31',
  scheduledTime: '09:00:00',
};
const schedule = { id: 42, ...input, completed: false };
const created = { message: 'Schedule created Successful' };
const requests = [];
let refreshes = 0;
let failRequest = false;
const json = (value, status = 200) =>
  new Response(JSON.stringify(value), { status });
const tokens = (id) => ({
  accessToken: `access-${id}`,
  refreshToken: `refresh-${id}`,
  tokenType: 'Bearer',
  expiresIn: 900,
});
const { AuthSession } = loadAuthModule({
  process: { env: { EXPO_PUBLIC_API_URL: 'http://localhost:18069' } },
  fetch: async (url, init) => {
    if (url.endsWith('/login')) return json(tokens(1));
    if (url.endsWith('/refresh')) {
      refreshes++;
      return json(tokens(2));
    }
    const token = init.headers.get('Authorization');
    assert.ok(token?.startsWith('Bearer access-'));
    if (failRequest) return json({ code: 'FORBIDDEN' }, 403);
    if (token === 'Bearer access-1') return json({ code: 'UNAUTHORIZED' }, 401);
    requests.push({
      path: new URL(url).pathname + new URL(url).search,
      method: init.method,
      body: init.body,
    });
    if (init.body)
      assert.equal(init.headers.get('Content-Type'), 'application/json');
    if (url.endsWith('/completion')) {
      schedule.completed = JSON.parse(init.body).completed;
      return json(schedule);
    }
    if (init.method === 'DELETE') return new Response(null, { status: 204 });
    if (init.method === 'POST') return json(created, 201);
    if (new URL(url).searchParams.has('date')) {
      return json(
        new URL(url).searchParams.get('date') === input.scheduledDate
          ? [schedule]
          : [],
      );
    }
    return json(schedule);
  },
});
const session = new AuthSession(
  {
    read: async () => null,
    write: async () => {},
    clear: async () => {},
  },
  () => {},
);
const api = createScheduleApi(session);
await assert.rejects(api.getSchedule(42), (error) => error.status === 401);
await session.login({ email: 'user@example.com', password: 'password123' });
assert.deepEqual(await api.createSchedule(input), created);
assert.deepEqual(await api.getSchedules(input.scheduledDate), [schedule]);
assert.deepEqual(await api.getSchedules('2026-11-01'), []);
assert.deepEqual(await api.getSchedule(42), schedule);
assert.deepEqual(await api.updateSchedule(42, input), schedule);
assert.equal(await api.deleteSchedule(42), undefined);
assert.deepEqual(await api.setCompletion(42, true), {
  ...schedule,
  completed: true,
});
assert.deepEqual(await api.setCompletion(42, false), {
  ...schedule,
  completed: false,
});
assert.equal(refreshes, 1);
assert.deepEqual(requests, [
  { path: '/api/v1/schedules', method: 'POST', body: JSON.stringify(input) },
  { path: '/api/v1/schedules?date=2026-10-31', method: 'GET', body: undefined },
  { path: '/api/v1/schedules?date=2026-11-01', method: 'GET', body: undefined },
  { path: '/api/v1/schedules/42', method: 'GET', body: undefined },
  { path: '/api/v1/schedules/42', method: 'PUT', body: JSON.stringify(input) },
  { path: '/api/v1/schedules/42', method: 'DELETE', body: undefined },
  {
    path: '/api/v1/schedules/42/completion',
    method: 'PUT',
    body: JSON.stringify({ completed: true }),
  },
  {
    path: '/api/v1/schedules/42/completion',
    method: 'PUT',
    body: JSON.stringify({ completed: false }),
  },
]);
failRequest = true;
await assert.rejects(
  api.setCompletion(42, true),
  (error) => error.status === 403,
);
await assert.rejects(api.deleteSchedule(42), (error) => error.status === 403);
console.log(
  'Schedule API checks passed (CRUD, URLs, authentication, refresh, 204, errors)',
);

assert.equal(
  typeof api.generateSchedule,
  'function',
  'Schedule generation must use the authenticated API',
);
assert.equal(
  typeof api.saveSchedule,
  'function',
  'Batch confirmation must use the authenticated API',
);
const generatedCalls = [];
const scheduleApi = createScheduleApi({
  request: async (path, init) => {
    generatedCalls.push({ path, init });
    return [];
  },
});
const signal = new AbortController().signal;
await scheduleApi.generateSchedule(
  {
    date: '2026-11-10',
    availableWindows: [{ start: '09:00:00', end: '10:00:00' }],
  },
  signal,
);
await scheduleApi.saveSchedule('2026-11-10', [
  { planName: '읽기', scheduledTime: '09:00:00', durationMinutes: 5 },
]);
assert.equal(generatedCalls[0].path, '/api/v1/schedules/generate');
assert.equal(generatedCalls[0].init.timeoutMs, 45000);
assert.equal(generatedCalls[0].init.signal, signal);
assert.equal(generatedCalls[1].path, '/api/v1/schedules/batch');
assert.equal(
  JSON.parse(generatedCalls[1].init.body).candidates[0].durationMinutes,
  5,
);

await scheduleApi.setReaction(42, 'ENJOYED');
await scheduleApi.setReaction(42, null);
assert.equal(generatedCalls[2].path, '/api/v1/schedules/42/reaction');
assert.equal(generatedCalls[2].init.method, 'PUT');
assert.equal(JSON.parse(generatedCalls[2].init.body).childReaction, 'ENJOYED');
assert.equal(JSON.parse(generatedCalls[3].init.body).childReaction, null);
console.log(
  'PASS explicit reaction replacement and null clearing use authenticated API',
);
