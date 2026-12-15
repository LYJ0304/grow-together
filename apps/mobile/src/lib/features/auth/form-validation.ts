import type { SignupConsent } from './signup-consent';
export const authValidationMessages = {
  name: {
    required: '이름을 입력해 주세요.',
    tooLong: '이름은 50자 이내로 입력해 주세요.',
  },
  passwordConfirmation: {
    required: '비밀번호를 다시 입력해 주세요.',
    mismatch: '비밀번호가 일치하지 않아요.',
  },
  termsAccepted: { required: '이용약관에 동의해 주세요.' },
  privacyAccepted: { required: '개인정보 수집·이용에 동의해 주세요.' },
  email: {
    format: '올바른 이메일 주소를 입력해 주세요.',
    tooLong: '이메일은 254자 이내로 입력해 주세요.',
  },
  password: {
    tooShort: '비밀번호를 8자 이상 입력해 주세요.',
    tooLong: '비밀번호는 72자 이내로 입력해 주세요.',
  },
} as const;
export type AuthFieldName =
  'name' | 'email' | 'password' | 'passwordConfirmation';
export type AuthFormValues = Record<AuthFieldName, string> &
  Partial<SignupConsent>;
export type AuthFormErrors = Partial<
  Record<AuthFieldName | keyof SignupConsent, string>
>;
export const authFieldOrder: AuthFieldName[] = [
  'name',
  'email',
  'password',
  'passwordConfirmation',
];
export function validateAuthForm(
  mode: 'login' | 'signup',
  values: AuthFormValues,
): AuthFormErrors {
  const errors: AuthFormErrors = {};
  if (mode === 'signup') {
    if (values.termsAccepted !== true)
      errors.termsAccepted = authValidationMessages.termsAccepted.required;
    if (values.privacyAccepted !== true)
      errors.privacyAccepted = authValidationMessages.privacyAccepted.required;
    if (!values.name.trim()) errors.name = authValidationMessages.name.required;
    else if (values.name.trim().length > 50)
      errors.name = authValidationMessages.name.tooLong;
  }
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim()))
    errors.email = authValidationMessages.email.format;
  else if (values.email.trim().length > 254)
    errors.email = authValidationMessages.email.tooLong;
  if (!values.password.trim() || values.password.length < 8)
    errors.password = authValidationMessages.password.tooShort;
  else if (values.password.length > 72)
    errors.password = authValidationMessages.password.tooLong;
  if (mode === 'signup') {
    if (!values.passwordConfirmation)
      errors.passwordConfirmation =
        authValidationMessages.passwordConfirmation.required;
    else if (values.password !== values.passwordConfirmation)
      errors.passwordConfirmation =
        authValidationMessages.passwordConfirmation.mismatch;
  }
  return errors;
}
