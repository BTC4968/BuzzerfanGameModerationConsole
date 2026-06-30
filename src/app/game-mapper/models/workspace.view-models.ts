// View-model shapes the Game Mapper workspace layout binds to. These are the
// display-formatted projections of the live API models (Game / MappedEvent /
// Clip); the mapping from the API shapes lives in GameMapperStore so the layout
// never touches the raw contract. Kept in their own file so both the page and
// the store can share them.

export type GameStatus = 'ready' | 'mapped' | 'live' | 'review' | 'archived';
export type GameFilter = 'all' | GameStatus;

export interface GameRecord {
  readonly id: string;
  readonly slug: string;
  readonly homeTeam: string;
  readonly awayTeam: string;
  readonly league: string;
  readonly venue: string;
  readonly kickoffAt: string;
  readonly durationMinutes: number;
  readonly status: GameStatus;
  readonly coverImageUrl: string;
  readonly videoUrl: string;
}

export interface ActivityEntry {
  readonly id: string;
  readonly minute: string;
  readonly team: string;
  readonly player: string;
  readonly action: string;
  readonly outcome: string;
  readonly zone: string;
  readonly mappedBy: string;
}

export interface ClipEntry {
  readonly id: string;
  readonly title: string;
  readonly range: string;
  readonly duration: string;
  readonly thumbnailUrl: string;
  readonly clippedBy: string;
  readonly comment: string | null;
}

export const STATUS_LABELS: Record<GameStatus, string> = {
  ready: 'In Queue',
  mapped: 'Mapped',
  live: 'In Progress',
  review: 'Needs Review',
  archived: 'Done',
};
