export type PostDraftSource = 'arena-set' | 'manual';

export interface PostDraft {
  readonly id: string;
  readonly createdAt: string;
  readonly source: PostDraftSource;
  readonly imageBlob: Blob;
  readonly previewUrl: string;
  readonly caption: string;
  readonly hashtags: readonly string[];
  readonly altText: string;
}
