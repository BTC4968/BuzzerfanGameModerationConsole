import { Injectable, computed, inject } from '@angular/core';

import { Member, MemberRole, Participant } from '../../sports/models/sport.model';
import { SportsApi } from '../../sports/services/sports-api.service';

/**
 * PlayerDataService — root-level single source of truth for player data.
 *
 * Sits in `common/services` so every feature module (live-match-console,
 * publishing, sports, etc.) can inject it without creating circular deps.
 *
 * Business rules enforced here:
 *  - A team must start with exactly 11 active players.
 *  - At most 1 active Goalkeeper per team at any time.
 *
 * The service delegates storage and mutations to `SportsApi`; it only adds
 * cross-cutting player queries on top.
 */

export interface PlayerSummary {
  readonly id: string;
  readonly participantId: string;
  readonly name: string;
  readonly number: number;
  readonly role: MemberRole;
  readonly photo: string | null;
  readonly isActive: boolean;
}

export interface TeamPlayerData {
  readonly participant: Participant;
  readonly activePlayers: readonly PlayerSummary[];
  readonly benchPlayers: readonly PlayerSummary[];
  readonly allPlayers: readonly PlayerSummary[];
  /** Validation flags */
  readonly hasValidStartingXI: boolean;
  readonly activeGkCount: number;
}

@Injectable({ providedIn: 'root' })
export class PlayerDataService {
  private readonly sportsApi = inject(SportsApi);

  // ---------------------------------------------------------------------------
  // Queries
  // ---------------------------------------------------------------------------

  /**
   * Returns a reactive signal for all players in a participant (team).
   * Consumers get live updates whenever SportsApi mutates state.
   */
  teamPlayersSignal(participantId: string) {
    return computed<TeamPlayerData | null>(() => {
      const participant = this.findParticipant(participantId);
      if (!participant) return null;
      return this.buildTeamPlayerData(participant);
    });
  }

  /**
   * Looks up a participant across all sports/bodies/orgs and returns
   * a reactive signal for its full player dataset.
   */
  participantByIdSignal(participantId: string) {
    return computed(() => this.findParticipant(participantId));
  }

  /**
   * Returns all players for a participant, flat, sorted by squad number.
   */
  allPlayersSignal(participantId: string) {
    return computed<readonly PlayerSummary[]>(() => {
      const participant = this.findParticipant(participantId);
      if (!participant) return [];
      return [...participant.members]
        .map(this.toSummary)
        .sort((a, b) => a.number - b.number);
    });
  }

  /**
   * Returns only active (on-field) players, sorted by number.
   */
  activePlayersSignal(participantId: string) {
    return computed<readonly PlayerSummary[]>(() => {
      const participant = this.findParticipant(participantId);
      if (!participant) return [];
      return [...participant.members]
        .filter((m) => m.isActive)
        .map(this.toSummary)
        .sort((a, b) => a.number - b.number);
    });
  }

  /**
   * Returns only bench / inactive players, sorted by number.
   */
  benchPlayersSignal(participantId: string) {
    return computed<readonly PlayerSummary[]>(() => {
      const participant = this.findParticipant(participantId);
      if (!participant) return [];
      return [...participant.members]
        .filter((m) => !m.isActive)
        .map(this.toSummary)
        .sort((a, b) => a.number - b.number);
    });
  }

  /**
   * Returns players of a specific role for a participant.
   */
  playersByRoleSignal(participantId: string, role: MemberRole) {
    return computed<readonly PlayerSummary[]>(() => {
      const participant = this.findParticipant(participantId);
      if (!participant) return [];
      return [...participant.members]
        .filter((m) => m.role === role)
        .map(this.toSummary)
        .sort((a, b) => a.number - b.number);
    });
  }

  // ---------------------------------------------------------------------------
  // Validation helpers (business rules)
  // ---------------------------------------------------------------------------

  /**
   * Business rule: a team must have exactly 11 active players to be match-ready.
   */
  isMatchReady(participantId: string): boolean {
    const participant = this.findParticipant(participantId);
    if (!participant) return false;
    const activeCount = participant.members.filter((m) => m.isActive).length;
    return activeCount === 11;
  }

  /**
   * Business rule: at most 1 active GK per team.
   * Returns true if adding/keeping this player as active GK is valid.
   */
  canActivateGoalkeeper(participantId: string, excludeMemberId?: string): boolean {
    const participant = this.findParticipant(participantId);
    if (!participant) return false;
    const activeGks = participant.members.filter(
      (m) => m.isActive && m.role === 'Goalkeeper' && m.id !== excludeMemberId,
    );
    return activeGks.length === 0;
  }

  /**
   * Returns the number of active goalkeepers for a team.
   */
  activeGoalkeeperCount(participantId: string): number {
    const participant = this.findParticipant(participantId);
    if (!participant) return 0;
    return participant.members.filter((m) => m.isActive && m.role === 'Goalkeeper').length;
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private findParticipant(participantId: string): Participant | null {
    for (const sport of this.sportsApi.sports()) {
      for (const body of sport.governingBodies) {
        for (const org of body.organisations) {
          const found = org.participants.find((p) => p.id === participantId);
          if (found) return found;
        }
      }
    }
    return null;
  }

  private buildTeamPlayerData(participant: Participant): TeamPlayerData {
    const allPlayers = [...participant.members]
      .map(this.toSummary)
      .sort((a, b) => a.number - b.number);

    const activePlayers = allPlayers.filter((p) => p.isActive);
    const benchPlayers = allPlayers.filter((p) => !p.isActive);
    const activeGkCount = activePlayers.filter((p) => p.role === 'Goalkeeper').length;

    return {
      participant,
      allPlayers,
      activePlayers,
      benchPlayers,
      hasValidStartingXI: activePlayers.length === 11,
      activeGkCount,
    };
  }

  private toSummary(member: Member): PlayerSummary {
    return {
      id: member.id,
      participantId: member.participantId,
      name: member.name,
      number: member.number,
      role: member.role,
      photo: member.photo,
      isActive: member.isActive,
    };
  }
}
