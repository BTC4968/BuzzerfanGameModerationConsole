import { Division } from './division.model';

export interface League {
  readonly id: string;
  readonly name: string;
  readonly country: string;
  readonly season: string;
  readonly divisions: readonly Division[];
}
