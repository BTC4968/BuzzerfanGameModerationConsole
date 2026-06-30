import { GameStatus } from './enums';

export interface Game {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly homeTeamId: string;
  readonly awayTeamId: string;
  readonly competition: string | null;
  readonly venueName: string | null;
  readonly venueLocation: string | null;
  readonly scheduledAt: string; // ISO 8601 UTC
  readonly status: GameStatus;
  readonly coverImageUrl: string | null;
  readonly videoUrl: string; // external YouTube URL
  readonly durationSec: number | null;
  readonly organisationId: string | null; // set when the game is an organisation's arena
  readonly eventCount: number; // computed
  readonly clipCount: number; // computed
  readonly createdAt: string; // ISO 8601 UTC
  readonly updatedAt: string; // ISO 8601 UTC
}

export interface PaginatedGames {
  readonly data: readonly Game[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface GamesQuery {
  readonly search?: string;
  readonly status?: GameStatus;
  readonly sort?: string; // e.g. 'scheduledAt:desc'; sortable: scheduledAt, title, status, createdAt
  readonly page?: number;
  readonly pageSize?: number; // default 20, max 100
}

// Fields the client sends on create; the server sets id, eventCount, clipCount,
// createdAt and updatedAt.
export interface CreateGameInput {
  readonly title: string;
  readonly slug: string;
  readonly homeTeamId: string;
  readonly awayTeamId: string;
  readonly scheduledAt: string;
  readonly videoUrl: string;
  readonly competition?: string | null;
  readonly venueName?: string | null;
  readonly venueLocation?: string | null;
  readonly status?: GameStatus; // defaults to 'in_queue'
  readonly coverImageUrl?: string | null;
  readonly durationSec?: number | null;
}

export type UpdateGameInput = Partial<CreateGameInput>;
