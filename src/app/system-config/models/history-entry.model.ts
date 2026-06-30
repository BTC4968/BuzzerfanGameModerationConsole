export type HistoryAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'approve'
  | 'reject'
  | 'request'
  | string;

export interface HistoryEntry {
  readonly id: string;
  readonly configurationId: string;
  readonly action: HistoryAction;
  readonly actorId: string;
  readonly actorEmail: string;
  readonly previousValue: string | null;
  readonly newValue: string | null;
  readonly note: string | null;
  readonly createdAt: string;
}
