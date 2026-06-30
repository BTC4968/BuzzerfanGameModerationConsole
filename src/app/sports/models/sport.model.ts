/**
 * Buzzer Intelligence hierarchical sport-management domain.
 *
 * Five levels, drill-down only:
 *   Sport -> Governing Body -> Organisation -> Participant -> Member
 *
 * Mocked today (in-memory seed) but the shape mirrors what the real API will
 * return so consumers can swap to HTTP later without changing the page code.
 */

export interface OnboardingMetadata {
  /** The org / participant / member has cleared onboarding review. */
  readonly onboarded: boolean;
  /** ISO timestamps used by the detail-header strip. */
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Filled only when onboarded === true. */
  readonly onboardedAt: string | null;
}

export interface Sport extends OnboardingMetadata {
  readonly id: string;
  readonly name: string;
  /** Single emoji shown in the sports table and detail header. */
  readonly emoji: string;
  /** Accent colour for the sport detail card pill (CSS hex). */
  readonly color: string;
  readonly governingBodies: readonly GoverningBody[];
}

export interface GoverningBody extends OnboardingMetadata {
  readonly id: string;
  readonly sportId: string;
  readonly name: string;
  /** Twitter-style handle used as the subtitle on the body header card. */
  readonly handle: string;
  readonly badge: string | null;
  readonly organisations: readonly Organisation[];
}

export interface Organisation extends OnboardingMetadata {
  readonly id: string;
  readonly governingBodyId: string;
  readonly name: string;
  readonly handle: string;
  readonly badge: string | null;
  readonly participants: readonly Participant[];
}

export interface Participant extends OnboardingMetadata {
  readonly id: string;
  readonly organisationId: string;
  readonly name: string;
  readonly handle: string;
  readonly badge: string | null;
  /** Other organisations this participant also competes in. */
  readonly competesIn: readonly { id: string; name: string }[];
  readonly members: readonly Member[];
}

export type MemberRole =
  | 'Goalkeeper'
  | 'Defender'
  | 'Defender/wing-back'
  | 'Centre-back'
  | 'Midfielder'
  | 'Winger'
  | 'Forward';

export interface Member {
  readonly id: string;
  readonly participantId: string;
  readonly name: string;
  /** Squad number shown as the big numeral on the member card. */
  readonly number: number;
  readonly role: MemberRole;
  readonly photo: string | null;
  /** Whether the player is currently active in the squad. */
  readonly isActive: boolean;
}
