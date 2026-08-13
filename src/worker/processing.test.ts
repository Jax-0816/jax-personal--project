import { describe, expect, it } from 'vitest';
import { UPDATE_SOURCE_PROCESSING_SQL } from './db';

describe('source processing persistence', () => {
  it('never replaces previously saved extracted text with an empty status update', () => {
    expect(UPDATE_SOURCE_PROCESSING_SQL).toContain("CASE WHEN ? = '' THEN extracted_text ELSE ? END");
  });
});
