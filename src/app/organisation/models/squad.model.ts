export interface SquadMember {
  readonly id: string;
  readonly organisationId: string;
  readonly userId: string;
  readonly position: string;
  readonly agreementEnd: string | null; // YYYY-MM-DD
  readonly displayName: string; // denormalized from user
  readonly photoUrl: string | null; // denormalized from athlete profile
  readonly age: number | null; // computed from birthDate; null if no profile
  readonly createdAt: string; // ISO 8601 UTC
  readonly updatedAt: string; // ISO 8601 UTC
}

// Sort query for the squad list: `<field>:asc|desc`, fields name|position|age|agreementEnd.
// Default name:asc.
export type SquadSort =
  | `${'name' | 'position' | 'age' | 'agreementEnd'}:${'asc' | 'desc'}`;

// Server sets id, organisationId (URL), displayName, photoUrl, age, timestamps.
export interface CreateSquadInput {
  readonly userId: string; // must reference an existing user
  readonly position: string;
  readonly agreementEnd?: string | null;
}

export interface UpdateSquadInput {
  readonly position?: string;
  readonly agreementEnd?: string | null;
}
