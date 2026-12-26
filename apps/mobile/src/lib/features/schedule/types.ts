export type ChildReaction = 'ENJOYED' | 'NEUTRAL' | 'DIFFICULT';

export type CreateScheduleResponse = {
  message: string;
};

export type ScheduleRequest = {
  planName: string;
  content?: string | null;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes?: number | null;
};

export type ScheduleResponse = {
  id: number;
  completed: boolean;
  aiRecommended?: boolean;
  childReaction?: ChildReaction | null;
  planName: string;
  content?: string | null;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes?: number | null;
};

export type ScheduleCandidate = {
  planName: string;
  content?: string | null;
  scheduledTime: string;
  durationMinutes: number;
};
export type SchedulePreview = {
  date: string;
  candidates: ScheduleCandidate[];
  unscheduled: {
    planName: string;
    content?: string | null;
    durationMinutes: number;
  }[];
};
export type ScheduleGenerationRequest = {
  date: string;
  instructions?: string;
  availableWindows: { start: string; end: string }[];
  maxCandidates?: number;
};
