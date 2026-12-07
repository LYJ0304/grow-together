import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const welcome = read('app/welcome.tsx');
assert(
  welcome.includes('label="시작하기"'),
  'primary action must start signup',
);
assert(welcome.includes('기존 회원 로그인'));
assert(!welcome.includes('오늘 둘러보기'));
assert(!read('app/_layout.tsx').includes('계속 둘러보기'));
for (const p of [
  'src/components/auth-screen.tsx',
  'src/components/auth-provider.tsx',
  'src/components/calendar-schedule-day.tsx',
  'app/_layout.tsx',
]) {
  assert(
    !/useGuestSave|useScheduleTrial|useGuestStore/.test(read(p)),
    p + ' must not resume guest data',
  );
}
console.log('PASS auth-first entry and no guest continuation');
