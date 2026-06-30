export interface Configuration {
  readonly id: string;
  readonly key: string;
  readonly configuration: string;
  readonly description: string;
  /** True once an admin has approved the current value, so it is available for use. */
  readonly available: boolean;
  /** True while an open change request is awaiting review for this configuration. */
  readonly hasPendingRequest: boolean;
  /** Id of the open request, so the UI can jump straight to the review queue. */
  readonly pendingRequestId: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateConfigurationInput {
  readonly key: string;
  readonly configuration: string;
  readonly description: string;
}

export interface UpdateConfigurationInput {
  readonly configuration: string;
  readonly description: string;
}
