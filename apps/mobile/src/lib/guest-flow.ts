import { create } from 'zustand';

export type GuestIntent =
  | { pathname: '/chat' | '/children' | '/report' | '/mypage' }
  | {
      pathname: '/calendar';
      params: { date: string; add?: 'true'; recommend?: 'true' };
    }
  | { pathname: '/diary'; params: { date: string; mode: 'create' } };

export type GuestDraft = { date: string; note: string; body: string };

export const useGuestFlow = create(() => ({
  intent: null as GuestIntent | null,
  draft: null as GuestDraft | null,
  resume: null as { intent: GuestIntent; epoch: number } | null,
  transfer: null as (GuestDraft & { epoch: number }) | null,
}));

export function resetGuestFlow() {
  useGuestFlow.setState({
    intent: null,
    draft: null,
    resume: null,
    transfer: null,
  });
}
