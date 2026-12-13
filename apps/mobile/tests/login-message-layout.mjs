import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(
  new URL('../src/components/auth-screen.tsx', import.meta.url),
  'utf8',
);
assert(
  source.includes('ReservedAuthMessage'),
  'login messages must reserve layout space before errors appear',
);
assert(
  source.includes('reserveErrorSpace={!isSignup}'),
  'signup layout must retain its existing behavior',
);
console.log('PASS login-only reserved message layout contract');
