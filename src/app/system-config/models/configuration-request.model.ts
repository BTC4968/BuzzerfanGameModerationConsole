export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface ConfigurationRequest {
  readonly id: string;
  readonly configurationId: string;
  readonly newValue: string;
  readonly newNote: string;
  readonly previousValue: string | null;
  readonly previousNote: string | null;
  readonly status: RequestStatus;
  readonly requestedBy: string;
  readonly reviewedBy: string | null;
  readonly rejectionReason: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateRequestInput {
  readonly configurationId: string;
  readonly configuration: string;
  readonly description: string;
}
