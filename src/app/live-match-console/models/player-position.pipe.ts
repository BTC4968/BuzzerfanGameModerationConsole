import { Pipe, PipeTransform } from '@angular/core';

import { getPositionShortLabel, getPositionTitle } from './player-position.util';

@Pipe({
  name: 'playerPosition',
  standalone: true,
})
export class PlayerPositionPipe implements PipeTransform {
  transform(position: string, mode: 'short' | 'title' = 'short'): string {
    return mode === 'title' ? getPositionTitle(position) : getPositionShortLabel(position);
  }
}
