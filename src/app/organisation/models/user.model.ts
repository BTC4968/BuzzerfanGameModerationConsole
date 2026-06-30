// A selectable auth user for the squad "Add member" picker. Sourced from the
// backend GET /api/users endpoint so a real userId can be chosen instead of
// being typed by hand.
export interface OrgUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}
