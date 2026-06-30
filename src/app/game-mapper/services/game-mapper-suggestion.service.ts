import { Injectable } from '@angular/core';

import { EventHalf } from '../models/enums';
import { Lineups, TeamWithPlayers } from '../models/team.model';
import { ActivityEntry } from '../models/workspace.view-models';

export interface GameMapperEventSuggestionContext {
  readonly currentTimeSec?: number | null;
  readonly selectedHalf?: EventHalf | null;
  readonly selectedTeamId?: string | null;
  readonly selectedTeamName?: string | null;
  readonly selectedPlayerId?: string | null;
  readonly selectedPlayerName?: string | null;
  readonly selectedActionLabel?: string | null;
  readonly selectedOutcomeLabel?: string | null;
  readonly selectedZone?: string | null;
  readonly lineups?: Lineups | null;
  readonly activityEntries?: readonly ActivityEntry[] | null;
}

export interface GameMapperEventSuggestion {
  readonly videoTimestamp: string;
  readonly videoTimestampSec: number;
  readonly half: EventHalf;
  readonly teamId: string;
  readonly teamName: string;
  readonly playerId: string;
  readonly playerName: string;
  readonly actionLabel: string;
  readonly outcomeLabel: string;
  readonly zone: string;
  readonly source: 'selection' | 'activity' | 'mixed';
}

interface AnchorEntry {
  readonly teamName: string;
  readonly playerName: string;
  readonly actionLabel: string;
  readonly outcomeLabel: string;
  readonly zone: string;
  readonly videoTimestampSec: number;
}

@Injectable({ providedIn: 'root' })
export class GameMapperSuggestionService {
  suggestEvent(context: GameMapperEventSuggestionContext): GameMapperEventSuggestion | null {
    const lineups = context.lineups;
    const teams = this.collectTeams(lineups);
    const entries = [...(context.activityEntries ?? [])];
    const anchor = this.pickAnchorEntry(context, entries);
    const selectedTeam = this.resolveTeam(context, teams);

    const team = selectedTeam ?? this.resolveTeamFromAnchor(anchor, teams);
    if (!team) {
      return null;
    }

    const player = this.resolvePlayer(context, team, teams, anchor);
    if (!player) {
      return null;
    }

    const videoTimestampSec = this.resolveTimestampSeconds(context, anchor);
    const half = this.resolveHalf(context, videoTimestampSec, anchor);
    const actionLabel = this.resolveActionLabel(context, anchor);
    const outcomeLabel = this.resolveOutcomeLabel(context, anchor);
    const zone = this.resolveZone(context, anchor);

    if (!half || !actionLabel || !outcomeLabel || !zone) {
      return null;
    }

    const source: GameMapperEventSuggestion['source'] =
      context.selectedTeamId || context.selectedPlayerId || context.selectedActionLabel || context.selectedOutcomeLabel || context.selectedZone
        ? 'selection'
        : anchor
          ? 'activity'
          : 'mixed';

    return {
      videoTimestampSec,
      videoTimestamp: formatClock(videoTimestampSec),
      half,
      teamId: team.id,
      teamName: team.name,
      playerId: player.id,
      playerName: player.displayName,
      actionLabel,
      outcomeLabel,
      zone,
      source,
    };
  }

  private collectTeams(lineups: Lineups | null | undefined): readonly TeamWithPlayers[] {
    if (!lineups) {
      return [];
    }

    return [lineups.home, lineups.away];
  }

  private pickAnchorEntry(
    context: GameMapperEventSuggestionContext,
    entries: readonly ActivityEntry[],
  ): AnchorEntry | null {
    if (entries.length === 0) {
      return null;
    }

    const selectedTeamName = normalize(context.selectedTeamName);
    const selectedPlayerName = normalize(context.selectedPlayerName);

    const entry =
      (selectedPlayerName
        ? entries.find((candidate) => normalize(candidate.player) === selectedPlayerName)
        : null) ??
      (selectedTeamName
        ? entries.find((candidate) => normalize(candidate.team) === selectedTeamName)
        : null) ??
      entries[0];

    const videoTimestampSec = parseClock(entry.minute) ?? 0;

    return {
      teamName: entry.team,
      playerName: entry.player,
      actionLabel: entry.action,
      outcomeLabel: entry.outcome,
      zone: entry.zone,
      videoTimestampSec,
    };
  }

  private resolveTeam(
    context: GameMapperEventSuggestionContext,
    teams: readonly TeamWithPlayers[],
  ): TeamWithPlayers | null {
    const selectedTeamId = normalize(context.selectedTeamId);
    const selectedTeamName = normalize(context.selectedTeamName);

    return (
      teams.find((team) => normalize(team.id) === selectedTeamId) ??
      teams.find((team) => normalize(team.name) === selectedTeamName) ??
      teams[0] ??
      null
    );
  }

  private resolveTeamFromAnchor(
    anchor: AnchorEntry | null,
    teams: readonly TeamWithPlayers[],
  ): TeamWithPlayers | null {
    if (!anchor) {
      return null;
    }

    const anchorTeam = normalize(anchor.teamName);
    return teams.find((team) => normalize(team.name) === anchorTeam) ?? null;
  }

  private resolvePlayer(
    context: GameMapperEventSuggestionContext,
    team: TeamWithPlayers,
    teams: readonly TeamWithPlayers[],
    anchor: AnchorEntry | null,
  ): TeamWithPlayers['players'][number] | null {
    const selectedPlayerId = normalize(context.selectedPlayerId);
    const selectedPlayerName = normalize(context.selectedPlayerName);

    const player =
      team.players.find((candidate) => normalize(candidate.id) === selectedPlayerId) ??
      team.players.find((candidate) => normalize(candidate.displayName) === selectedPlayerName) ??
      this.resolvePlayerFromAnchor(anchor, team) ??
      team.players[0] ??
      this.resolvePlayerAcrossTeams(selectedPlayerId, selectedPlayerName, teams);

    return player ?? null;
  }

  private resolvePlayerFromAnchor(
    anchor: AnchorEntry | null,
    team: TeamWithPlayers,
  ): TeamWithPlayers['players'][number] | null {
    if (!anchor) {
      return null;
    }

    const anchorPlayer = normalize(anchor.playerName);
    return team.players.find((candidate) => normalize(candidate.displayName) === anchorPlayer) ?? null;
  }

  private resolvePlayerAcrossTeams(
    selectedPlayerId: string,
    selectedPlayerName: string,
    teams: readonly TeamWithPlayers[],
  ): TeamWithPlayers['players'][number] | null {
    for (const team of teams) {
      const player =
        team.players.find((candidate) => normalize(candidate.id) === selectedPlayerId) ??
        team.players.find((candidate) => normalize(candidate.displayName) === selectedPlayerName);
      if (player) {
        return player;
      }
    }

    return null;
  }

  private resolveTimestampSeconds(
    context: GameMapperEventSuggestionContext,
    anchor: AnchorEntry | null,
  ): number {
    const currentTimeSec = sanitizeSeconds(context.currentTimeSec);
    if (currentTimeSec !== null) {
      return currentTimeSec;
    }

    if (anchor) {
      return anchor.videoTimestampSec;
    }

    return 0;
  }

  private resolveHalf(
    context: GameMapperEventSuggestionContext,
    videoTimestampSec: number,
    anchor: AnchorEntry | null,
  ): EventHalf | null {
    if (context.selectedHalf) {
      return context.selectedHalf;
    }

    if (anchor) {
      return inferHalf(anchor.videoTimestampSec);
    }

    return inferHalf(videoTimestampSec);
  }

  private resolveActionLabel(
    context: GameMapperEventSuggestionContext,
    anchor: AnchorEntry | null,
  ): string | null {
    const selectedActionLabel = normalizeLabel(context.selectedActionLabel);
    if (selectedActionLabel) {
      return selectedActionLabel;
    }

    return anchor ? anchor.actionLabel : 'Pass';
  }

  private resolveOutcomeLabel(
    context: GameMapperEventSuggestionContext,
    anchor: AnchorEntry | null,
  ): string | null {
    const selectedOutcomeLabel = normalizeLabel(context.selectedOutcomeLabel);
    if (selectedOutcomeLabel) {
      return selectedOutcomeLabel;
    }

    return anchor ? anchor.outcomeLabel : 'Complete';
  }

  private resolveZone(
    context: GameMapperEventSuggestionContext,
    anchor: AnchorEntry | null,
  ): string | null {
    const selectedZone = normalizeZone(context.selectedZone);
    if (selectedZone) {
      return selectedZone;
    }

    return anchor ? anchor.zone : 'RC3';
  }
}

function inferHalf(seconds: number): EventHalf {
  return seconds >= 45 * 60 ? 'second' : 'first';
}

function sanitizeSeconds(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }

  return Math.floor(value);
}

function parseClock(value: string): number | null {
  const match = /^(\d{1,3}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const minutes = Number(match[1]);
  const seconds = Number(match[2]);
  if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds < 0 || seconds >= 60) {
    return null;
  }

  return minutes * 60 + seconds;
}

function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

function normalizeLabel(value: string | null | undefined): string | null {
  const normalized = (value ?? '').trim();
  return normalized.length > 0 ? normalized : null;
}

function normalizeZone(value: string | null | undefined): string | null {
  const normalized = (value ?? '').trim().toUpperCase();
  if (!normalized) {
    return null;
  }

  if (normalized === 'LM' || normalized === 'CM' || normalized === 'RM') {
    return normalized;
  }

  if (/^(L|LC|C|RC|R)([1-8])$/.test(normalized)) {
    return normalized;
  }

  return /^([A-E])([1-8])$/.test(normalized) ? normalized : null;
}
