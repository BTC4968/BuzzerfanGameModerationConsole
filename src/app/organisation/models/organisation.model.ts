export interface Organisation {
  readonly id: string;
  readonly name: string;
  readonly type: string; // e.g. "Football Club"
  readonly crestUrl: string | null;
  readonly country: string | null;
  readonly createdAt: string; // ISO 8601 UTC
  readonly updatedAt: string; // ISO 8601 UTC
}
