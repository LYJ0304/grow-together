import { createClient } from '../../api/client';
import type { AuthSession } from '../auth';
import type {
  ChildReaction,
  CreateScheduleResponse,
  ScheduleRequest,
  ScheduleResponse,
  SchedulePreview,
  ScheduleGenerationRequest,
  ScheduleCandidate,
} from './types';

export function createScheduleApi(session: Pick<AuthSession, 'request'>) {
  const client = createClient(session.request.bind(session));
  return {
    generateSchedule(
      input: ScheduleGenerationRequest,
      signal?: AbortSignal,
    ): Promise<SchedulePreview> {
      return client.post<SchedulePreview>('/api/v1/schedules/generate', input, {
        timeoutMs: 45000,
        signal,
      });
    },
    saveSchedule(
      date: string,
      candidates: ScheduleCandidate[],
    ): Promise<ScheduleResponse[]> {
      return client.post<ScheduleResponse[]>('/api/v1/schedules/batch', {
        date,
        candidates,
      });
    },
    async createSchedule(input: ScheduleRequest): Promise<CreateScheduleResponse> {
      return client.post<CreateScheduleResponse>('/api/v1/schedules', input);
    },
    getScheduledDates(month: string): Promise<string[]> {
      return client.get<string[]>(`/api/v1/schedules/month?month=${encodeURIComponent(month)}`);
    },
    async getSchedules(date: string): Promise<ScheduleResponse[]> {
      return client.get<ScheduleResponse[]>(
        `/api/v1/schedules?date=${encodeURIComponent(date)}`,
      );
    },
    async getSchedule(id: number): Promise<ScheduleResponse> {
      return client.get<ScheduleResponse>(`/api/v1/schedules/${id}`);
    },
    async updateSchedule(id: number, input: ScheduleRequest): Promise<ScheduleResponse> {
      return client.put<ScheduleResponse>(`/api/v1/schedules/${id}`, input);
    },
    async setCompletion(id: number, completed: boolean): Promise<ScheduleResponse> {
      return client.put<ScheduleResponse>(`/api/v1/schedules/${id}/completion`, {
        completed,
      });
    },
    async setReaction(
      id: number,
      childReaction: ChildReaction | null,
    ): Promise<ScheduleResponse> {
      return client.put<ScheduleResponse>(`/api/v1/schedules/${id}/reaction`, {
        childReaction,
      });
    },
    async deleteSchedule(id: number): Promise<void> {
      return client.delete<void>(`/api/v1/schedules/${id}`);
    },
  };
}
