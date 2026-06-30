export type PlayerAvailability = 'active' | 'bench' | 'unavailable';
export type PlayerDisciplineStatus = 'active' | 'subbed_out' | 'sent_off';

export interface Player {
  readonly id: string;
  readonly squadNumber: number;
  readonly firstName: string;
  readonly lastName: string;
  readonly displayName: string;
  readonly position: string;
  readonly availability: PlayerAvailability;
  readonly disciplineStatus: PlayerDisciplineStatus;
  readonly yellowCards: number;
}
