export interface DateMeta {
  day: number;
  month: number;
  weekDay: number;
  year: number;
}

export interface HistoryEntry {
  dateMeta: DateMeta;
  isoDate: string;
  plasticBottle: number;
  timestamp: number;
}

export interface RecyclingStats {
  total: number;
  session: number;
  history: Record<string, HistoryEntry>;
  trashIsFull: boolean;
  docking: boolean;
}

export interface VideoGenerationState {
  isLoading: boolean;
  videoUri: string | null;
  error: string | null;
  statusMessage: string;
}