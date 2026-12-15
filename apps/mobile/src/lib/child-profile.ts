import type { Personalization } from './onboarding';
export const childGenderLabels = { MALE: '남', FEMALE: '여' } as const;
export type ChildGender = keyof typeof childGenderLabels;

export type ChildProfile = {
  name: string;
  birthday: string;
  gender?: ChildGender;
  personalization?: Personalization;
};
export type ChildProfileErrors = { name?: string; birthday?: string };

export function validateChildProfile(
  profile: ChildProfile,
): ChildProfileErrors {
  const errors: ChildProfileErrors = {};
  if (!profile.name.trim()) errors.name = childWarnings.missingName;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(profile.birthday.trim());
  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  if (match) {
    date.setFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  if (
    !match ||
    Number(match[1]) < 1 ||
    date.getFullYear() !== Number(match[1]) ||
    date.getMonth() + 1 !== Number(match[2]) ||
    date.getDate() !== Number(match[3])
  ) {
    errors.birthday = childWarnings.invalidBirthday;
  } else {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date > today) errors.birthday = childWarnings.futureBirthday;
  }
  if (profile.name.trim().length > 50) errors.name = childWarnings.longName;
  return errors;
}

export const childWarnings = {
  missingName: '아이 이름을 입력해주세요.',
  longName: '아이 이름은 50자 이내로 입력해주세요.',
  invalidBirthday: '생년월일을 올바른 YYYY-MM-DD 형식으로 입력해주세요.',
  futureBirthday: '생년월일은 오늘 또는 이전 날짜로 입력해주세요.',
};
