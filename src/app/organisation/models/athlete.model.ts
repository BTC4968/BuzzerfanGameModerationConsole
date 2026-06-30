export interface CareerHistoryEntry {
  readonly id: string;
  readonly role: string;
  readonly clubName: string;
  readonly clubCrestUrl: string | null;
  readonly startDate: string; // YYYY-MM-DD
  readonly endDate: string | null; // null = current club
  readonly isCurrent: boolean;
}

export interface AthleteProfile {
  readonly id: string;
  readonly userId: string;
  readonly displayName: string; // from user.name
  readonly email: string; // from user.email
  readonly photoUrl: string | null;
  readonly birthDate: string; // YYYY-MM-DD
  readonly age: number | null; // computed from birthDate
  readonly nationality: string | null;
  readonly position: string;
  readonly heightCm: number | null;
  readonly weightKg: number | null;
  readonly gameIq: string | null;
  readonly health: string | null;
  readonly experienceYears: number | null;
  readonly caps: number | null;
  readonly isProfessional: boolean;
  readonly isVerified: boolean;
  readonly awards: readonly string[]; // never null; [] if none
  readonly careerHistory: readonly CareerHistoryEntry[]; // current club first
  readonly participations: readonly unknown[]; // always [] in v1
  readonly createdAt: string; // ISO 8601 UTC
  readonly updatedAt: string; // ISO 8601 UTC
}

// PATCH /api/athletes/:userId. All optional; displayName/email/age are not settable.
export interface UpdateAthleteInput {
  readonly photoUrl?: string | null;
  readonly birthDate?: string; // YYYY-MM-DD
  readonly nationality?: string | null;
  readonly position?: string;
  readonly heightCm?: number | null;
  readonly weightKg?: number | null;
  readonly gameIq?: string | null;
  readonly health?: string | null;
  readonly experienceYears?: number | null;
  readonly caps?: number | null;
  readonly isProfessional?: boolean;
  readonly isVerified?: boolean;
  readonly awards?: readonly string[];
}
