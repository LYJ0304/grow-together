import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { loadAuthModule } from './auth-loader.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const { outputText } = ts.transpileModule(
  readFileSync(
    new URL('../src/lib/features/diary/diaryApi.ts', import.meta.url),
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
        assert.fail('Diary requests must use the authenticated session'),
    };
  },
});
vm.runInNewContext(outputText, {
  module,
  exports: module.exports,
  AbortController,
  setTimeout,
  clearTimeout,
  fetch: async (url, options) => {
    assert.equal(url, 'https://example.com/upload');
    assert.equal(options.method, 'PUT');
    assert.equal(options.headers['Content-Type'], 'image/jpeg');
    assert.deepEqual([...options.body], [1, 2, 3]);
    return { ok: !failUpload };
  },
  require: (name) => {
    if (name === 'base64-js') return require('base64-js');
    assert.equal(name, '../../api/client');
    return clientModule.exports;
  },
});
const { createDiaryApi } = module.exports;
assert.equal(
  typeof createDiaryApi,
  'function',
  'Diary API must accept an authenticated session',
);

const input = { content: '오늘의 일기', scheduleIds: [2], diaryFiles: [] };
const createInput = { ...input, diaryDate: '2026-11-10' };
const diary = {
  id: 42,
  diaryDate: '2026-11-10',
  content: input.content,
  schedules: [],
  diaryFiles: [],
};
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
      path: new URL(url).pathname,
      method: init.method,
      body: init.body,
    });
    if (init.body)
      assert.equal(init.headers.get('Content-Type'), 'application/json');
    return init.method === 'DELETE'
      ? new Response(null, { status: 204 })
      : json(diary);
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
const api = createDiaryApi(session);
await assert.rejects(api.getDiary(42), (error) => error.status === 401);
await session.login({ email: 'user@example.com', password: 'password123' });
assert.deepEqual(await api.createDiary(createInput), diary);
assert.deepEqual(await api.getDiary(42), diary);
assert.deepEqual(await api.updateDiary(42, input), diary);
assert.equal(await api.deleteDiary(42), undefined);
assert.equal(refreshes, 1);
assert.deepEqual(requests, [
  { path: '/api/v1/diary', method: 'POST', body: JSON.stringify(createInput) },
  { path: '/api/v1/diary/42', method: 'GET', body: undefined },
  { path: '/api/v1/diary/42', method: 'PUT', body: JSON.stringify(input) },
  { path: '/api/v1/diary/42', method: 'DELETE', body: undefined },
]);
failRequest = true;
await assert.rejects(api.deleteDiary(42), (error) => error.status === 403);
console.log(
  'Diary API checks passed (CRUD, URLs, authentication, refresh, 204, errors)',
);

const dateRequests = [];
const dateApi = createDiaryApi({
  request: async (path) => {
    dateRequests.push(path);
    if (path.includes('month=')) return [{ id: 42, diaryDate: '2026-11-10' }];
    return { ...diary, diaryDate: '2026-11-10' };
  },
});
assert.deepEqual(await dateApi.getMonth('2026-11'), [
  { id: 42, diaryDate: '2026-11-10' },
]);
assert.equal((await dateApi.getByDate('2026-11-10')).diaryDate, '2026-11-10');
assert.deepEqual(dateRequests, [
  '/api/v1/diary?month=2026-11',
  '/api/v1/diary/by-date?date=2026-11-10',
]);

const fileId = '6e2fa5ee-db2c-4de4-b068-404c1c65ebac';
const uploadRequests = [];
let failUpload = true;
const uploadApi = createDiaryApi({
  async request(path, options) {
    uploadRequests.push(path);
    assert.equal(options.method, 'POST');
    if (path === '/api/files/presigned-url') {
      assert.equal(JSON.parse(options.body).fileSize, 3);
      return { fileId, uploadUrl: 'https://example.com/upload' };
    }
    return { id: fileId };
  },
});
await assert.rejects(
  uploadApi.uploadPhoto('data:image/jpeg;base64,AQID'),
  /업로드/,
);
assert.deepEqual(uploadRequests, ['/api/files/presigned-url']);
failUpload = false;
assert.equal(
  await uploadApi.uploadPhoto('data:image/jpeg;base64,AQID'),
  fileId,
);
assert.deepEqual(uploadRequests.slice(1), [
  '/api/files/presigned-url',
  `/api/files/${fileId}/complete`,
]);
console.log(
  'Diary photo upload uses binary PUT and only confirms successful uploads',
);
