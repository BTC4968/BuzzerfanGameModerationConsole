export interface Clip {
  readonly id: string;
  readonly gameId: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly title: string;
  readonly comment: string | null;
  readonly eventId: string | null;
  readonly clippedByUserId: string;
  readonly clippedByName: string;
  readonly createdAt: string; // ISO 8601 UTC
  readonly updatedAt: string; // ISO 8601 UTC
}

// Fields the client sends on create; the server sets id, gameId (from URL),
// clippedBy* and timestamps.
export interface CreateClipInput {
  readonly startSec: number;
  readonly endSec: number; // must be > startSec, and within durationSec if set
  readonly title: string;
  readonly comment?: string | null;
  readonly eventId?: string | null; // must reference an event in the same game
}

export type UpdateClipInput = Partial<CreateClipInput>;
