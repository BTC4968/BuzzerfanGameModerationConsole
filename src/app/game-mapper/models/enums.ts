export type GameStatus = 'in_queue' | 'in_progress' | 'done';

export type EventHalf = 'first' | 'second' | 'extra_first' | 'extra_second';

export type EventAction =
  | 'pass'
  | 'shot'
  | 'cross'
  | 'dribble'
  | 'tackle'
  | 'interception'
  | 'clearance'
  | 'foul'
  | 'other';

export type EventOutcome =
  | 'complete'
  | 'incomplete'
  | 'on_target'
  | 'off_target'
  | 'won'
  | 'lost';

export type EventIntensity = 'low' | 'medium' | 'high';
