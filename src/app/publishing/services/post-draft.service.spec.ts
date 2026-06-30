import { TestBed } from '@angular/core/testing';

import { PostDraftService } from './post-draft.service';

describe('PostDraftService', () => {
  let service: PostDraftService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PostDraftService);
  });

  it('starts with an empty drafts list', () => {
    expect(service.drafts()).toEqual([]);
  });

  it('saves a draft and returns it with generated id and previewUrl', () => {
    const blob = new Blob(['test'], { type: 'image/png' });
    const draft = service.saveDraft({
      imageBlob: blob,
      caption: 'Test caption',
      hashtags: ['football', 'buzzer'],
      altText: 'Test alt',
      source: 'arena-set',
    });

    expect(draft.id).toMatch(/^draft-/);
    expect(draft.caption).toBe('Test caption');
    expect(draft.hashtags).toEqual(['football', 'buzzer']);
    expect(draft.altText).toBe('Test alt');
    expect(draft.source).toBe('arena-set');
    expect(draft.previewUrl).toBeTruthy();
    expect(draft.createdAt).toBeTruthy();
    expect(service.drafts().length).toBe(1);
    expect(service.drafts()[0]).toBe(draft);
  });

  it('prepends new drafts so the most recent is first', () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    const first = service.saveDraft({ imageBlob: blob, source: 'arena-set' });
    const second = service.saveDraft({ imageBlob: blob, source: 'manual' });

    expect(service.drafts().length).toBe(2);
    expect(service.drafts()[0]).toBe(second);
    expect(service.drafts()[1]).toBe(first);
  });

  it('defaults caption, hashtags, and altText when not provided', () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    const draft = service.saveDraft({ imageBlob: blob, source: 'manual' });

    expect(draft.caption).toBe('');
    expect(draft.hashtags).toEqual([]);
    expect(draft.altText).toBe('');
  });

  it('removes a draft by id', () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    const draft = service.saveDraft({ imageBlob: blob, source: 'arena-set' });

    service.removeDraft(draft.id);

    expect(service.drafts().length).toBe(0);
  });

  it('does nothing when removing a non-existent id', () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    service.saveDraft({ imageBlob: blob, source: 'arena-set' });

    service.removeDraft('does-not-exist');

    expect(service.drafts().length).toBe(1);
  });

  it('clears all drafts', () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    service.saveDraft({ imageBlob: blob, source: 'arena-set' });
    service.saveDraft({ imageBlob: blob, source: 'manual' });

    service.clearDrafts();

    expect(service.drafts().length).toBe(0);
  });
});
