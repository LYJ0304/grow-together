import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
assert(
  source('app/index.tsx').includes("navigate('/login', drawn)"),
  'line drawing must hand off directly to login',
);
assert(
  source('app/welcome.tsx').includes('<Redirect href="/login"'),
  'welcome must be a compatibility redirect',
);
assert(source('app/_layout.tsx').includes('redirectTo="/login"'));
assert(
  source('src/components/auth-screen.tsx').includes(
    "useLaunchTransition('/login')",
  ),
  'login must measure the destination emblem',
);
console.log('PASS direct login entry and emblem handoff contract');
