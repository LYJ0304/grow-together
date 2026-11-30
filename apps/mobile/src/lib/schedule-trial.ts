import { create } from 'zustand';

export const trialActivities = {
  book: {
    title: '함께 그림책 읽기',
    durationMinutes: 10,
    category: '언어 놀이',
  },
  blocks: { title: '블록 쌓기', durationMinutes: 15, category: '소근육 놀이' },
  sounds: {
    title: '동물 소리 따라 하기',
    durationMinutes: 10,
    category: '표현 놀이',
  },
} as const;

export const trialTimes = ['09:00', '14:00', '16:00', '19:00'] as const;
type TrialDraft = {
  activity: keyof typeof trialActivities;
  time: (typeof trialTimes)[number] | null;
  date: string;
};
type ReadyTrial = TrialDraft & { time: (typeof trialTimes)[number] };

export const useScheduleTrial = create<{
  draft: TrialDraft | null;
  continuation: { draft: ReadyTrial; epoch: number; routed: boolean } | null;
}>(() => ({ draft: null, continuation: null }));

export function trialEndTime(
  time: NonNullable<TrialDraft['time']>,
  duration: number,
) {
  const [hours, minutes] = time.split(':').map(Number);
  const end = hours * 60 + minutes + duration;
  return [Math.floor(end / 60), end % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
