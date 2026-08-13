export type ContentStatus = 'inbox' | 'draft' | 'organized' | 'archived';
export type Visibility = 'private' | 'published';
export type ProcessingStatus = 'pending' | 'processing' | 'ready' | 'needs_input' | 'failed';
export type SourceType = 'text' | 'markdown' | 'web' | 'file' | 'image' | 'audio' | 'video';

export interface Source {
  id: string;
  type: SourceType;
  title: string;
  sourceUrl: string | null;
  r2Key: string | null;
  mimeType: string | null;
  extractedText: string;
  status: ProcessingStatus;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  slug: string;
  body: string;
  summary: string;
  status: ContentStatus;
  visibility: Visibility;
  sourceId: string | null;
  sourceUrl: string | null;
  r2Key: string | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  deletedAt?: string | null;
  tags: string[];
  topicIds: string[];
}

export interface Topic {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: 'knowledge' | 'project';
  visibility: Visibility;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  itemCount?: number;
}

export interface RelationSuggestion {
  itemId: string;
  reason: string;
}

export interface AiSuggestionPayload {
  summary: string;
  keyPoints: string[];
  tags: string[];
  topic: string;
  relations: RelationSuggestion[];
}

export interface PublicKnowledgeItem {
  id: string;
  title: string;
  slug: string;
  body: string;
  summary: string;
  publishedAt: string | null;
  updatedAt: string;
  tags: string[];
  topicIds: string[];
}

function uniqueStrings(values: unknown[], caseInsensitive = false) {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = caseInsensitive ? trimmed.toLocaleLowerCase() : trimmed;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export function createSlug(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[：:，,。.!！?？/\\]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'untitled';
}

function isPrivateIpv4(hostname: string) {
  const parts = hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10
    || parts[0] === 127
    || (parts[0] === 169 && parts[1] === 254)
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
    || (parts[0] === 192 && parts[1] === 168);
}

export function validateSourceUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('网页地址不可用');
  }
  const hostname = url.hostname.toLocaleLowerCase();
  if (!['http:', 'https:'].includes(url.protocol)
    || hostname === 'localhost'
    || hostname.endsWith('.local')
    || hostname === '::1'
    || isPrivateIpv4(hostname)) {
    throw new Error('网页地址不可用');
  }
  return url.toString();
}

export function assertPublishable(item: Pick<KnowledgeItem, 'title' | 'summary' | 'body' | 'status'>) {
  if (item.status !== 'organized' || !item.title.trim() || !item.summary.trim() || !item.body.trim()) {
    throw new Error('发布前必须完成整理并填写标题、摘要和正文');
  }
}

export function normalizeAiSuggestion(value: unknown): AiSuggestionPayload {
  if (!value || typeof value !== 'object') throw new Error('AI 建议格式无效');
  const input = value as Record<string, unknown>;
  const summary = typeof input.summary === 'string' ? input.summary.trim() : '';
  if (!summary || !Array.isArray(input.keyPoints) || !Array.isArray(input.tags)) {
    throw new Error('AI 建议格式无效');
  }

  const keyPoints = uniqueStrings(input.keyPoints);
  const tags = uniqueStrings(input.tags, true);
  const topic = typeof input.topic === 'string' ? input.topic.trim() : '';
  const relations = Array.isArray(input.relations)
    ? input.relations.flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const item = entry as Record<string, unknown>;
        const itemId = typeof item.itemId === 'string' ? item.itemId.trim() : '';
        const reason = typeof item.reason === 'string' ? item.reason.trim() : '';
        return itemId && reason ? [{ itemId, reason }] : [];
      })
    : [];

  return { summary, keyPoints, tags, topic, relations };
}

export function toPublicKnowledgeItem(item: KnowledgeItem): PublicKnowledgeItem {
  if (item.visibility !== 'published') throw new Error('不能公开私有内容');
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    body: item.body,
    summary: item.summary,
    publishedAt: item.publishedAt,
    updatedAt: item.updatedAt,
    tags: item.tags,
    topicIds: item.topicIds,
  };
}

export function toPublicKnowledgeItems(items: KnowledgeItem[]) {
  return items.map(toPublicKnowledgeItem);
}
