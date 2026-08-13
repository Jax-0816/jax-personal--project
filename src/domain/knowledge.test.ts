import { describe, expect, it } from 'vitest';
import {
  assertPublishable,
  createSlug,
  normalizeAiSuggestion,
  toPublicKnowledgeItem,
  toPublicKnowledgeItems,
  validateSourceUrl,
  type KnowledgeItem,
} from './knowledge';

describe('createSlug', () => {
  it('creates stable readable slugs and removes unsafe punctuation', () => {
    expect(createSlug('AI 工作流：从收集到输出')).toBe('ai-工作流-从收集到输出');
  });
});

describe('normalizeAiSuggestion', () => {
  it('keeps valid suggestions and removes duplicate empty values', () => {
    expect(normalizeAiSuggestion({
      summary: '  一段摘要  ',
      keyPoints: ['要点一', '', '要点一', '要点二'],
      tags: ['AI', ' ai ', '工作流'],
      topic: '内容系统',
      relations: [{ itemId: 'item-1', reason: '互相补充' }],
    })).toEqual({
      summary: '一段摘要',
      keyPoints: ['要点一', '要点二'],
      tags: ['AI', '工作流'],
      topic: '内容系统',
      relations: [{ itemId: 'item-1', reason: '互相补充' }],
    });
  });

  it('rejects malformed model output', () => {
    expect(() => normalizeAiSuggestion({ summary: '', keyPoints: 'bad' })).toThrow('AI 建议格式无效');
  });
});

describe('toPublicKnowledgeItem', () => {
  it('returns a public DTO without private storage or source fields', () => {
    const item: KnowledgeItem = {
      id: 'item-1',
      title: '公开条目',
      slug: 'public-item',
      body: '# 正文',
      summary: '摘要',
      status: 'organized',
      visibility: 'published',
      sourceId: 'private-source',
      sourceUrl: 'https://private.example',
      r2Key: 'private/key.pdf',
      pinned: true,
      createdAt: '2026-08-12T00:00:00.000Z',
      updatedAt: '2026-08-12T01:00:00.000Z',
      publishedAt: '2026-08-12T02:00:00.000Z',
      tags: ['AI'],
      topicIds: ['topic-1'],
    };

    expect(toPublicKnowledgeItem(item)).toEqual({
      id: 'item-1',
      title: '公开条目',
      slug: 'public-item',
      body: '# 正文',
      summary: '摘要',
      publishedAt: '2026-08-12T02:00:00.000Z',
      updatedAt: '2026-08-12T01:00:00.000Z',
      tags: ['AI'],
      topicIds: ['topic-1'],
    });
  });

  it('refuses to serialize private content', () => {
    const privateItem = { visibility: 'private' } as KnowledgeItem;
    expect(() => toPublicKnowledgeItem(privateItem)).toThrow('不能公开私有内容');
  });

  it('sanitizes every item returned by a public collection endpoint', () => {
    const item = {
      id: 'item-1', title: '公开条目', slug: 'public-item', body: '正文', summary: '摘要',
      status: 'organized', visibility: 'published', sourceId: 'source-secret', sourceUrl: 'https://private.example',
      r2Key: 'private/file.pdf', pinned: false, createdAt: '2026-08-12T00:00:00.000Z',
      updatedAt: '2026-08-12T00:00:00.000Z', publishedAt: '2026-08-12T00:00:00.000Z',
      tags: [], topicIds: [],
    } as KnowledgeItem;

    expect(toPublicKnowledgeItems([item])).toEqual([expect.not.objectContaining({
      sourceId: expect.anything(), sourceUrl: expect.anything(), r2Key: expect.anything(),
    })]);
  });
});

describe('validateSourceUrl', () => {
  it('accepts public http and https pages', () => {
    expect(validateSourceUrl('https://example.com/article')).toBe('https://example.com/article');
  });

  it('rejects local, private and non-http destinations', () => {
    for (const url of ['http://localhost:8080', 'http://127.0.0.1', 'http://10.1.2.3', 'file:///etc/passwd']) {
      expect(() => validateSourceUrl(url)).toThrow('网页地址不可用');
    }
  });
});

describe('assertPublishable', () => {
  it('requires organized content with a title, summary and body', () => {
    expect(() => assertPublishable({ title: '标题', summary: '摘要', body: '# 正文', status: 'organized' })).not.toThrow();
    expect(() => assertPublishable({ title: '标题', summary: '', body: '# 正文', status: 'organized' })).toThrow('发布前');
    expect(() => assertPublishable({ title: '标题', summary: '摘要', body: '# 正文', status: 'draft' })).toThrow('发布前');
  });
});
