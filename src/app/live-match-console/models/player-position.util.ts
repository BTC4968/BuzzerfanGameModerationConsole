const POSITION_OPTIONS = [
  { full: 'Goalkeeper', short: 'GK' },
  { full: 'Defender', short: 'DF' },
  { full: 'Defender/wing-back', short: 'WB' },
  { full: 'Centre-back', short: 'CB' },
  { full: 'Midfielder', short: 'MF' },
  { full: 'Winger', short: 'WG' },
  { full: 'Forward', short: 'FW' },
] as const;

type PositionOption = (typeof POSITION_OPTIONS)[number];

const POSITION_LOOKUP = new Map<string, PositionOption>(
  POSITION_OPTIONS.flatMap((option) => [
    [option.full.toLowerCase(), option],
    [option.short.toLowerCase(), option],
  ]),
);

function getPositionOption(position: string): PositionOption | null {
  return POSITION_LOOKUP.get(position.trim().toLowerCase()) ?? null;
}

export function getPositionShortLabel(position: string): string {
  return getPositionOption(position)?.short ?? position;
}

export function getPositionTitle(position: string): string {
  return getPositionOption(position)?.full ?? position;
}

