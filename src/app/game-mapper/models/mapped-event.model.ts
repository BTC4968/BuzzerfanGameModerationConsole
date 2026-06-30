import { EventAction, EventHalf, EventIntensity, EventOutcome } from './enums';

export interface MappedEvent {
  readonly id: string;
  readonly gameId: string;
  readonly videoTimestampSec: number;
  readonly half: EventHalf;
  readonly teamId: string;
  readonly teamName: string; // denormalized
  readonly teamCode: string; // denormalized
  readonly playerId: string;
  readonly playerDisplayName: string; // denormalized
  readonly playerSquadNumber: number; // denormalized
  readonly action: EventAction;
  readonly outcome: EventOutcome;
  readonly intensity: EventIntensity;
  readonly zone: string; // matches ^[A-E][1-8]$
  readonly mappedByUserId: string;
  readonly mappedByName: string;
  readonly createdAt: string; // ISO 8601 UTC
  readonly updatedAt: string; // ISO 8601 UTC
}

export interface EventFilters {
  readonly teamId?: string;
  readonly playerId?: string;
  readonly action?: EventAction;
  readonly outcome?: EventOutcome;
  readonly half?: EventHalf;
  readonly intensity?: EventIntensity;
  readonly sort?: string; // default 'videoTimestampSec:asc'; sortable: videoTimestampSec, createdAt
}

// Fields the client sends on create; the server sets id, gameId (from URL),
// mappedBy*, the denormalized team/player fields, and timestamps.
export interface CreateEventInput {
  readonly videoTimestampSec: number;
  readonly half: EventHalf;
  readonly teamId: string;
  readonly playerId: string;
  readonly action: EventAction;
  readonly outcome: EventOutcome;
  readonly intensity: EventIntensity;
  readonly zone: string; // ^[A-E][1-8]$
}

// mappedBy* are never updatable.
export type UpdateEventInput = Partial<CreateEventInput>;
