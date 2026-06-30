import { Injectable, signal } from '@angular/core';

import { PostDraft, PostDraftSource } from '../models/post-draft.model';

/**
 * Decoupled handoff between Arena Set's image generator and the Publish a
 * post flow. Arena Set saves a draft after generating; Publish a post lists
 * drafts above the file picker and prefills the composer when one is
 * picked.
 *
 * Backed by an in-memory store today (the "simulated backend" Asmir asked
 * for). Swap this implementation with one that calls a real /api/drafts
 * Vercel Function later; nothing else changes since consumers depend on
 * the service shape, not on where the data lives.
 */
@Injectable({ providedIn: 'root' })
export class PostDraftService {
  private readonly _drafts = signal<readonly PostDraft[]>([]);
  readonly drafts = this._drafts.asReadonly();

  saveDraft(input: {
    imageBlob: Blob;
    caption?: string;
    hashtags?: readonly string[];
    altText?: string;
    source: PostDraftSource;
  }): PostDraft {
    const draft: PostDraft = {
      id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      source: input.source,
      imageBlob: input.imageBlob,
      previewUrl: URL.createObjectURL(input.imageBlob),
      caption: input.caption ?? '',
      hashtags: input.hashtags ?? [],
      altText: input.altText ?? '',
    };
    this._drafts.update((current) => [draft, ...current]);
    return draft;
  }

  removeDraft(id: string): void {
    const removed = this._drafts().find((draft) => draft.id === id);
    if (removed) {
      URL.revokeObjectURL(removed.previewUrl);
    }
    this._drafts.update((current) => current.filter((draft) => draft.id !== id));
  }

  clearDrafts(): void {
    for (const draft of this._drafts()) {
      URL.revokeObjectURL(draft.previewUrl);
    }
    this._drafts.set([]);
  }
}
