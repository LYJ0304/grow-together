import { create } from 'zustand';

export const ageBands = [
  { min: 0, max: 5 },
  { min: 6, max: 11 },
  { min: 12, max: 17 },
  { min: 18, max: 23 },
  { min: 24, max: 35 },
  { min: 36, max: 47 },
] as const;

export type AgeBand = (typeof ageBands)[number];

export function ageLabel(age: AgeBand) {
  return `${age.min}~${age.max}개월`;
}

// Guest exploration stays in memory and never reads account or child data.
export const useGuestStore = create<{
  age: AgeBand | null;
  selectAge(age: AgeBand | null): void;
}>((set) => ({
  age: null,
  selectAge: (age) => set({ age }),
}));
