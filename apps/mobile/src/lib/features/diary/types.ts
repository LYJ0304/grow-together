import type { ScheduleResponse } from '../schedule/types';

export type DiaryFileRequest = { imageUrl: string } | { fileId: string };

export type DiaryRequest = {
  content?: string | null;
  scheduleIds: number[];
  diaryFiles: DiaryFileRequest[];
};

export type DiaryFileResponse = {
  id: number;
  imageUrl: string;
  fileId?: string;
};

export type DiaryCreateRequest = DiaryRequest & { diaryDate: string };

export type DiarySummary = { id: number; diaryDate: string };

export type DiaryResponse = {
  diaryDate: string | null;
  id: number;
  content?: string | null;
  schedules: ScheduleResponse[];
  diaryFiles: DiaryFileResponse[];
};
