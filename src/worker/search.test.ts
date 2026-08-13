import { describe, expect, it } from 'vitest';
import { buildKnowledgeSearch } from './search';

describe('buildKnowledgeSearch', () => {
  it('combines FTS5 with a Chinese-friendly substring fallback', () => {
    const result = buildKnowledgeSearch('端到端验收');
    expect(result.sql).toContain('knowledge_search MATCH ?');
    expect(result.sql).toContain('knowledge_items.title LIKE ?');
    expect(result.sql).toContain('tags.name LIKE ?');
    expect(result.bindings).toContain('%端到端验收%');
  });

  it('escapes LIKE wildcards supplied by a user', () => {
    expect(buildKnowledgeSearch('100%_完成').bindings).toContain('%100\\%\\_完成%');
  });
});
