import { create } from 'zustand';
import { ApiError } from '../api/errors';
import type { AuthSession } from '../features/auth';
import { createDiaryApi } from '../features/diary/diaryApi';
import { createTodoApi } from '../features/todo/todoApi';
import type { ScheduleCandidate } from '../features/todo/types';

export type GuestDraft = {
  date: string;
  todo: ScheduleCandidate | null;
  diary: string;
};

type Result = 'pending' | 'saved' | 'error' | 'uncertain' | 'conflict';
export type GuestSave = {
  draft: GuestDraft;
  epoch: number;
  routed: boolean;
  running: boolean;
  todo: Result;
  diary: Result;
};

export const useGuestSave = create<{
  draft: GuestDraft | null;
  continuation: GuestSave | null;
}>(() => ({ draft: null, continuation: null }));

function failure(error: unknown): Result {
  return error instanceof ApiError && error.status > 0 && error.status < 500
    ? 'error'
    : 'uncertain';
}

export async function saveGuestRecords(client: AuthSession, epoch: number) {
  const save = useGuestSave.getState().continuation;
  if (!save || save.epoch !== epoch || save.running) return false;
  const { draft } = save;
  const isCurrent = () => {
    const session = client.getSnapshot();
    return (
      session.status === 'authenticated' &&
      session.epoch === epoch &&
      useGuestSave.getState().continuation?.draft === draft
    );
  };
  const update = (fields: Partial<GuestSave>) => {
    const current = useGuestSave.getState().continuation;
    if (current && isCurrent()) {
      useGuestSave.setState({ continuation: { ...current, ...fields } });
    }
  };
  if (!isCurrent()) return false;
  update({ running: true });
  let todo = save.todo;
  let diary = save.diary;

  const input = draft.todo;
  if (input && todo !== 'saved') {
    const api = createTodoApi(client);
    try {
      const existing = await api.getTodos(draft.date);
      if (!isCurrent()) return false;
      const matching = existing.some(
        (item) =>
          item.planName === input.planName &&
          item.content === input.content &&
          item.scheduledDate === draft.date &&
          item.scheduledTime.slice(0, 5) === input.scheduledTime.slice(0, 5) &&
          item.durationMinutes === input.durationMinutes,
      );
      if (matching) todo = 'saved';
      else if (todo !== 'uncertain') {
        try {
          await api.saveSchedule(draft.date, [input]);
          todo = 'saved';
        } catch (error) {
          todo =
            error instanceof ApiError && error.status === 409
              ? 'conflict'
              : failure(error);
        }
      }
    } catch {
      if (todo !== 'uncertain') todo = 'error';
    }
    update({ todo });
  }
  if (!isCurrent()) return false;
  if (draft.diary && diary !== 'saved') {
    const api = createDiaryApi(client);
    try {
      await api.createDiary({
        diaryDate: draft.date,
        content: draft.diary,
        todoIds: [],
        diaryFiles: [],
      });
      diary = 'saved';
    } catch (error) {
      diary = failure(error);
      if (error instanceof ApiError && error.status === 409) {
        diary = 'conflict';
        try {
          const existing = await api.getByDate(draft.date);
          if (existing.content === draft.diary) diary = 'saved';
        } catch {
          // Keep the draft available even when a conflicting diary can't be read.
        }
      }
    }
  }
  if (!isCurrent()) return false;
  update({ diary, running: false });
  return (!input || todo === 'saved') && (!draft.diary || diary === 'saved');
}
