export type StaffCategory =
  | 'club_president'
  | 'executive_management'
  | 'operations_administration';

export interface Staff {
  readonly id: string;
  readonly organisationId: string;
  readonly name: string;
  readonly roleTitle: string;
  readonly category: StaffCategory;
  readonly nationality: string | null;
  readonly photoUrl: string | null;
  readonly createdAt: string; // ISO 8601 UTC
  readonly updatedAt: string; // ISO 8601 UTC
}

// Server sets id, organisationId (URL), timestamps.
export interface CreateStaffInput {
  readonly name: string;
  readonly roleTitle: string;
  readonly category: StaffCategory; // 400 on unknown value
  readonly nationality?: string | null;
  readonly photoUrl?: string | null;
}

export interface UpdateStaffInput {
  readonly name?: string;
  readonly roleTitle?: string;
  readonly category?: StaffCategory;
  readonly nationality?: string | null;
  readonly photoUrl?: string | null;
}
