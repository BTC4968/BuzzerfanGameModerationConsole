import { Injectable, computed, effect, signal } from '@angular/core';
import { Observable, of } from 'rxjs';

import {
  GoverningBody,
  Member,
  MemberRole,
  Organisation,
  Participant,
  Sport,
} from '../models/sport.model';
import { mockSports } from '../data/sports.mock';

export interface SportRowStat {
  readonly bodies: number;
  readonly orgs: number;
  readonly participants: number;
}

export interface SportTotals {
  readonly sports: number;
  readonly governingBodies: number;
  readonly organisations: number;
  readonly participants: number;
}

export interface NewSportInput {
  readonly name: string;
  readonly emoji: string;
  readonly color: string;
}

export interface NewGoverningBodyInput {
  readonly name: string;
  readonly handle: string;
  readonly badge?: string | null;
}

export interface NewOrganisationInput {
  readonly name: string;
  readonly handle: string;
  readonly badge?: string | null;
}

export interface NewParticipantInput {
  readonly name: string;
  readonly handle: string;
  readonly badge?: string | null;
}

export interface NewMemberInput {
  readonly name: string;
  readonly number: number;
  readonly role: MemberRole;
  readonly photo?: string | null;
  readonly isActive?: boolean;
}


function slug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function uniqueId(prefix: string, base: string, existing: ReadonlySet<string>): string {
  const root = `${prefix}-${slug(base)}`;
  if (!existing.has(root)) return root;
  let n = 2;
  while (existing.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function pendingMeta() {
  const ts = nowIso();
  return { onboarded: false, createdAt: ts, updatedAt: ts, onboardedAt: null as string | null };
}

function onboardingStamp(onboarded: boolean, current: string | null): string | null {
  if (!onboarded) return null;
  return current ?? nowIso();
}

const STORAGE_KEY = 'buzzer-intel-sports';

/**
 * Bump SEED_VERSION whenever the SHAPE of seeded data changes (new fields
 * on Sport / GoverningBody / Organisation / Participant / Member, removed
 * fields, semantic meaning changes, etc.). Existing users whose cached
 * tree was persisted under a different version will be auto-reseeded on
 * their next load, instead of having to click "Reset to seed" manually.
 *
 * Do NOT bump when only the seed *data* changes (added more clubs, fixed
 * a player name, etc.) — additive data changes don't require eviction
 * because the model shape is unchanged.
 *
 * History:
 *   1 — initial release
 *   2 — Member.isActive added (squad activation flag)
 */
const SEED_VERSION = 2;

interface PersistedBlob {
  readonly version: number;
  readonly tree: readonly Sport[];
}

function loadInitialSports(): readonly Sport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return mockSports;
    const parsed: unknown = JSON.parse(raw);
    // Legacy shape (bare array, pre-versioning) or non-object: drop and reseed.
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return mockSports;
    }
    const blob = parsed as Partial<PersistedBlob>;
    if (blob.version !== SEED_VERSION) return mockSports;
    if (!Array.isArray(blob.tree)) return mockSports;
    return blob.tree;
  } catch {
    return mockSports;
  }
}

/**
 * Sport-management data source for the Buzzer Intelligence pages.
 *
 * Today: signal-backed in-memory store seeded from sports.mock.ts and
 * persisted to localStorage so additions / edits / deletes survive a
 * page refresh. When the real /api/sports endpoint lands, swap the
 * loadFromStorage / persistEffect bodies for HttpClient calls and the
 * service surface stays put.
 */
@Injectable({ providedIn: 'root' })
export class SportsApi {
  private readonly _sports = signal<readonly Sport[]>(loadInitialSports());
  readonly sports = this._sports.asReadonly();
  readonly query = signal('');

  constructor() {
    effect(() => {
      const list = this._sports();
      try {
        const blob: PersistedBlob = { version: SEED_VERSION, tree: list };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(blob));
      } catch {
        // Quota exceeded or storage disabled; ignore. State remains in-memory.
      }
    });
  }

  /** Wipe local edits and reload the seed. */
  resetToSeed(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    this._sports.set(mockSports);
  }

  readonly totals = computed<SportTotals>(() => {
    const list = this._sports();
    let bodies = 0;
    let orgs = 0;
    let participants = 0;
    for (const sport of list) {
      bodies += sport.governingBodies.length;
      for (const body of sport.governingBodies) {
        orgs += body.organisations.length;
        for (const org of body.organisations) {
          participants += org.participants.length;
        }
      }
    }
    return { sports: list.length, governingBodies: bodies, organisations: orgs, participants };
  });

  sportRowStats(sportId: string): SportRowStat {
    const sport = this._sports().find((s) => s.id === sportId);
    if (!sport) return { bodies: 0, orgs: 0, participants: 0 };
    let orgs = 0;
    let participants = 0;
    for (const body of sport.governingBodies) {
      orgs += body.organisations.length;
      for (const org of body.organisations) {
        participants += org.participants.length;
      }
    }
    return { bodies: sport.governingBodies.length, orgs, participants };
  }

  // ----- read (signal preferred; observable kept for compatibility) -----

  sportSignal(sportId: string) {
    return computed(() => this._sports().find((s) => s.id === sportId) ?? null);
  }

  bodySignal(sportId: string, bodyId: string) {
    return computed(
      () =>
        this._sports()
          .find((s) => s.id === sportId)
          ?.governingBodies.find((b) => b.id === bodyId) ?? null,
    );
  }

  organisationSignal(sportId: string, bodyId: string, orgId: string) {
    return computed(
      () =>
        this._sports()
          .find((s) => s.id === sportId)
          ?.governingBodies.find((b) => b.id === bodyId)
          ?.organisations.find((o) => o.id === orgId) ?? null,
    );
  }

  participantSignal(sportId: string, bodyId: string, orgId: string, participantId: string) {
    return computed(
      () =>
        this._sports()
          .find((s) => s.id === sportId)
          ?.governingBodies.find((b) => b.id === bodyId)
          ?.organisations.find((o) => o.id === orgId)
          ?.participants.find((p) => p.id === participantId) ?? null,
    );
  }

  listSports$(): Observable<readonly Sport[]> {
    return of(this._sports());
  }

  getSport$(sportId: string): Observable<Sport | null> {
    return of(this._sports().find((s) => s.id === sportId) ?? null);
  }

  getGoverningBody$(sportId: string, bodyId: string): Observable<GoverningBody | null> {
    return of(this.bodySignal(sportId, bodyId)());
  }

  getOrganisation$(
    sportId: string,
    bodyId: string,
    organisationId: string,
  ): Observable<Organisation | null> {
    return of(this.organisationSignal(sportId, bodyId, organisationId)());
  }

  getParticipant$(
    sportId: string,
    bodyId: string,
    organisationId: string,
    participantId: string,
  ): Observable<Participant | null> {
    return of(this.participantSignal(sportId, bodyId, organisationId, participantId)());
  }

  // ----- write -----

  addSport(input: NewSportInput): Sport {
    const existing = new Set(this._sports().map((s) => s.id));
    const sport: Sport = {
      id: uniqueId('sport', input.name, existing),
      name: input.name,
      emoji: input.emoji,
      color: input.color,
      ...pendingMeta(),
      governingBodies: [],
    };
    this._sports.update((list) => [...list, sport]);
    return sport;
  }

  addGoverningBody(sportId: string, input: NewGoverningBodyInput): GoverningBody | null {
    const sport = this._sports().find((s) => s.id === sportId);
    if (!sport) return null;
    const existing = new Set(sport.governingBodies.map((b) => b.id));
    const body: GoverningBody = {
      id: uniqueId('body', input.name, existing),
      sportId,
      name: input.name,
      handle: input.handle,
      badge: input.badge ?? null,
      ...pendingMeta(),
      organisations: [],
    };
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : { ...s, governingBodies: [...s.governingBodies, body], updatedAt: nowIso() },
      ),
    );
    return body;
  }

  addOrganisation(
    sportId: string,
    bodyId: string,
    input: NewOrganisationInput,
  ): Organisation | null {
    const body = this.bodySignal(sportId, bodyId)();
    if (!body) return null;
    const existing = new Set(body.organisations.map((o) => o.id));
    const organisation: Organisation = {
      id: uniqueId('organisation', input.name, existing),
      governingBodyId: bodyId,
      name: input.name,
      handle: input.handle,
      badge: input.badge ?? null,
      ...pendingMeta(),
      participants: [],
    };
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: [...b.organisations, organisation],
                    },
              ),
            },
      ),
    );
    return organisation;
  }

  addParticipant(
    sportId: string,
    bodyId: string,
    orgId: string,
    input: NewParticipantInput,
  ): Participant | null {
    const org = this.organisationSignal(sportId, bodyId, orgId)();
    if (!org) return null;
    const existing = new Set(org.participants.map((p) => p.id));
    const participant: Participant = {
      id: uniqueId('participant', input.name, existing),
      organisationId: orgId,
      name: input.name,
      handle: input.handle,
      badge: input.badge ?? null,
      ...pendingMeta(),
      competesIn: [{ id: orgId, name: org.name }],
      members: [],
    };
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.map((o) =>
                        o.id !== orgId
                          ? o
                          : {
                              ...o,
                              updatedAt: nowIso(),
                              participants: [...o.participants, participant],
                            },
                      ),
                    },
              ),
            },
      ),
    );
    return participant;
  }

  // ----- update (patch + onboarding toggle) -----

  updateSport(sportId: string, patch: Partial<NewSportInput> & { onboarded?: boolean }): void {
    this._sports.update((list) =>
      list.map((s) => {
        if (s.id !== sportId) return s;
        const onboarded = patch.onboarded ?? s.onboarded;
        return {
          ...s,
          name: patch.name ?? s.name,
          emoji: patch.emoji ?? s.emoji,
          color: patch.color ?? s.color,
          onboarded,
          onboardedAt: onboardingStamp(onboarded, s.onboardedAt),
          updatedAt: nowIso(),
        };
      }),
    );
  }

  updateGoverningBody(
    sportId: string,
    bodyId: string,
    patch: Partial<NewGoverningBodyInput> & { onboarded?: boolean },
  ): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) => {
                if (b.id !== bodyId) return b;
                const onboarded = patch.onboarded ?? b.onboarded;
                return {
                  ...b,
                  name: patch.name ?? b.name,
                  handle: patch.handle ?? b.handle,
                  badge: patch.badge === undefined ? b.badge : patch.badge,
                  onboarded,
                  onboardedAt: onboardingStamp(onboarded, b.onboardedAt),
                  updatedAt: nowIso(),
                };
              }),
            },
      ),
    );
  }

  updateOrganisation(
    sportId: string,
    bodyId: string,
    orgId: string,
    patch: Partial<NewOrganisationInput> & { onboarded?: boolean },
  ): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.map((o) => {
                        if (o.id !== orgId) return o;
                        const onboarded = patch.onboarded ?? o.onboarded;
                        return {
                          ...o,
                          name: patch.name ?? o.name,
                          handle: patch.handle ?? o.handle,
                          badge: patch.badge === undefined ? o.badge : patch.badge,
                          onboarded,
                          onboardedAt: onboardingStamp(onboarded, o.onboardedAt),
                          updatedAt: nowIso(),
                        };
                      }),
                    },
              ),
            },
      ),
    );
  }

  updateParticipant(
    sportId: string,
    bodyId: string,
    orgId: string,
    participantId: string,
    patch: Partial<NewParticipantInput> & { onboarded?: boolean },
  ): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.map((o) =>
                        o.id !== orgId
                          ? o
                          : {
                              ...o,
                              updatedAt: nowIso(),
                              participants: o.participants.map((p) => {
                                if (p.id !== participantId) return p;
                                const onboarded = patch.onboarded ?? p.onboarded;
                                return {
                                  ...p,
                                  name: patch.name ?? p.name,
                                  handle: patch.handle ?? p.handle,
                                  badge: patch.badge === undefined ? p.badge : patch.badge,
                                  onboarded,
                                  onboardedAt: onboardingStamp(onboarded, p.onboardedAt),
                                  updatedAt: nowIso(),
                                };
                              }),
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  updateMember(
    sportId: string,
    bodyId: string,
    orgId: string,
    participantId: string,
    memberId: string,
    patch: Partial<NewMemberInput>,
  ): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.map((o) =>
                        o.id !== orgId
                          ? o
                          : {
                              ...o,
                              updatedAt: nowIso(),
                              participants: o.participants.map((pp) =>
                                pp.id !== participantId
                                  ? pp
                                  : {
                                      ...pp,
                                      updatedAt: nowIso(),
                                      members: pp.members.map((m) =>
                                        m.id !== memberId
                                          ? m
                                          : {
                                              ...m,
                                              name: patch.name ?? m.name,
                                              number: patch.number ?? m.number,
                                              role: patch.role ?? m.role,
                                              photo:
                                                patch.photo === undefined ? m.photo : patch.photo,
                                              isActive:
                                                patch.isActive === undefined ? m.isActive : patch.isActive,
                                            },
                                      ),
                                    },
                              ),
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  removeSport(sportId: string): void {
    this._sports.update((list) => list.filter((s) => s.id !== sportId));
  }

  removeGoverningBody(sportId: string, bodyId: string): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.filter((b) => b.id !== bodyId),
            },
      ),
    );
  }

  removeOrganisation(sportId: string, bodyId: string, orgId: string): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.filter((o) => o.id !== orgId),
                    },
              ),
            },
      ),
    );
  }

  removeParticipant(sportId: string, bodyId: string, orgId: string, participantId: string): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.map((o) =>
                        o.id !== orgId
                          ? o
                          : {
                              ...o,
                              updatedAt: nowIso(),
                              participants: o.participants.filter((p) => p.id !== participantId),
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  removeMember(
    sportId: string,
    bodyId: string,
    orgId: string,
    participantId: string,
    memberId: string,
  ): void {
    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.map((o) =>
                        o.id !== orgId
                          ? o
                          : {
                              ...o,
                              updatedAt: nowIso(),
                              participants: o.participants.map((pp) =>
                                pp.id !== participantId
                                  ? pp
                                  : {
                                      ...pp,
                                      updatedAt: nowIso(),
                                      members: pp.members.filter((m) => m.id !== memberId),
                                    },
                              ),
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  addMember(
    sportId: string,
    bodyId: string,
    orgId: string,
    participantId: string,
    input: NewMemberInput,
  ): Member | null {
    const p = this.participantSignal(sportId, bodyId, orgId, participantId)();
    if (!p) return null;
    const existing = new Set(p.members.map((m) => m.id));
    const member: Member = {
      id: uniqueId(`member-${slug(input.name)}`, String(input.number), existing),
      participantId,
      name: input.name,
      number: input.number,
      role: input.role,
      photo: input.photo ?? null,
      isActive: input.isActive ?? true,
    };

    this._sports.update((list) =>
      list.map((s) =>
        s.id !== sportId
          ? s
          : {
              ...s,
              updatedAt: nowIso(),
              governingBodies: s.governingBodies.map((b) =>
                b.id !== bodyId
                  ? b
                  : {
                      ...b,
                      updatedAt: nowIso(),
                      organisations: b.organisations.map((o) =>
                        o.id !== orgId
                          ? o
                          : {
                              ...o,
                              updatedAt: nowIso(),
                              participants: o.participants.map((pp) =>
                                pp.id !== participantId
                                  ? pp
                                  : { ...pp, updatedAt: nowIso(), members: [...pp.members, member] },
                              ),
                            },
                      ),
                    },
              ),
            },
      ),
    );
    return member;
  }
}
