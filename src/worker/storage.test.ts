import { describe, expect, it } from 'vitest';
import { storageCapabilities } from './storage';

describe('storageCapabilities', () => {
  it('keeps text knowledge available when R2 is not configured', () => {
    expect(storageCapabilities({})).toEqual({
      attachments: false,
      fileUploads: false,
      textKnowledge: true,
    });
  });

  it('enables attachment features when an R2 binding exists', () => {
    expect(storageCapabilities({ KNOWLEDGE_FILES: {} as R2Bucket })).toEqual({
      attachments: true,
      fileUploads: true,
      textKnowledge: true,
    });
  });
});
