import { client } from '../api/client';
import type { SchedulePreview } from '../features/todo/types';
import type { AgeBand } from './store';

export const guestSituations = {
  PLAY: '집에서 할 놀이',
  QUIET: '잠들기 전 차분한 시간',
  ROUTINE: '정리·준비 습관',
} as const;

export type GuestSituation = keyof typeof guestSituations;

export function getGuestWindow(start: string, minutes: number) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)) return null;
  const [hours, mins] = start.split(':').map(Number);
  const end = hours * 60 + mins + minutes;
  if (end >= 24 * 60) return null;
  const endTime = [Math.floor(end / 60), end % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  return { start, end: endTime };
}

export async function previewGuestSchedule(
  date: string,
  age: AgeBand | null,
  situation: GuestSituation | null,
  window: { start: string; end: string },
  signal: AbortSignal,
) {
  const preview = await client.post<SchedulePreview>(
    '/api/v1/todos/guest-preview',
    {
      date,
      ageBand: age ? `MONTHS_${age.min}_${age.max}` : null,
      situation,
      window,
    },
    { timeoutMs: 45000, signal },
  );
  if (preview?.date !== date || !Array.isArray(preview.candidates)) {
    throw new Error('Invalid guest schedule preview');
  }
  return preview;
}
