import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const schema = readFileSync(new URL('../../migrations/0001_knowledge.sql', import.meta.url), 'utf8');
const legacyImport = readFileSync(new URL('../../migrations/0003_legacy_import.sql', import.meta.url), 'utf8');

describe('knowledge database schema', () => {
  it.each([
    'sources',
    'knowledge_items',
    'content_versions',
    'topics',
    'topic_items',
    'tags',
    'item_tags',
    'relations',
    'ai_suggestions',
    'outputs',
    'processing_jobs',
  ])('creates the %s table', (table) => {
    expect(schema).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`));
  });

  it('creates and maintains an FTS5 search index', () => {
    expect(schema).toContain('CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_search USING fts5');
    expect(schema).toContain('CREATE TRIGGER IF NOT EXISTS knowledge_items_ai');
    expect(schema).toContain('CREATE TRIGGER IF NOT EXISTS knowledge_items_au');
    expect(schema).toContain('CREATE TRIGGER IF NOT EXISTS knowledge_items_ad');
  });

  it('stores one-time browser imports in the formal database', () => {
    expect(legacyImport).toContain('CREATE TABLE IF NOT EXISTS settings');
    expect(legacyImport).toContain('legacy_import_completed_at');
  });
});
