import assert from 'node:assert/strict';
import { validateAuthForm } from '../src/lib/features/auth/form-validation.ts';
const valid = {
  termsAccepted: true,
  privacyAccepted: true,
  name: '보호자',
  email: 'parent@example.com',
  password: '12345678',
  passwordConfirmation: '12345678',
};
assert.deepEqual(
  Object.keys(
    validateAuthForm('signup', {
      termsAccepted: true,
      privacyAccepted: true,
      name: '',
      email: '',
      password: '',
      passwordConfirmation: '',
    }),
  ),
  ['name', 'email', 'password', 'passwordConfirmation'],
);
assert(
  validateAuthForm('signup', {
    ...valid,
    termsAccepted: false,
    privacyAccepted: false,
  }).termsAccepted,
);
assert.deepEqual(validateAuthForm('signup', valid), {});
assert.deepEqual(
  validateAuthForm('login', { ...valid, name: '', passwordConfirmation: '' }),
  {},
);
for (const [field, value] of [
  ['name', '가'.repeat(51)],
  ['email', 'a'.repeat(243) + '@example.com'],
  ['password', 'a'.repeat(73)],
])
  assert(validateAuthForm('signup', { ...valid, [field]: value })[field]);
const boundary = {
  termsAccepted: true,
  privacyAccepted: true,
  name: '가'.repeat(50),
  email: 'a'.repeat(242) + '@example.com',
  password: 'a'.repeat(72),
  passwordConfirmation: 'a'.repeat(72),
};
assert.deepEqual(validateAuthForm('signup', boundary), {});
assert(validateAuthForm('signup', { ...valid, password: '1234567' }).password);
assert(validateAuthForm('signup', { ...valid, password: '        ' }).password);
assert(
  validateAuthForm('signup', { ...valid, passwordConfirmation: 'different' })
    .passwordConfirmation,
);
const spaced = {
  ...valid,
  name: ' 보호자 ',
  email: ' parent@example.com ',
  password: ' abcdef ',
  passwordConfirmation: ' abcdef ',
};
const snapshot = structuredClone(spaced);
assert.deepEqual(validateAuthForm('signup', spaced), {});
assert.deepEqual(spaced, snapshot);

assert(
  validateAuthForm('signup', { ...valid, privacyAccepted: false })
    .privacyAccepted,
);
assert(
  validateAuthForm('signup', { ...valid, termsAccepted: undefined })
    .termsAccepted,
);
assert.deepEqual(
  validateAuthForm('login', {
    ...valid,
    termsAccepted: false,
    privacyAccepted: false,
  }),
  {},
);

console.log('auth form validation passed');
