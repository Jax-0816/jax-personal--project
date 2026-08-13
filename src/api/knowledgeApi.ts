import type { KnowledgeItem, PublicKnowledgeItem, Source, Topic } from '../domain/knowledge';

export interface DashboardStats {
  item_count: number;
  pending_count: number;
  topic_count: number;
  published_count: number;
  suggestion_count: number;
}

export interface StorageCapabilities {
  attachments: boolean;
  fileUploads: boolean;
  textKnowledge: true;
}

export interface AiSuggestionRecord {
  id: string;
  item_id: string;
  payload: {
    summary: string;
    keyPoints: string[];
    tags: string[];
    topic: string;
    relations: Array<{ itemId: string; reason: string }>;
  };
  model: string;
  prompt_version: string;
  status: 'pending' | 'accepted' | 'rejected' | 'stale';
  created_at: string;
}

export interface KnowledgeOutput {
  id: string;
  topicId: string;
  title: string;
  slug: string;
  body: string;
  summary: string;
  visibility: 'private' | 'published';
  citations: string[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || `请求失败（${response.status}）`);
  }
  return response.json() as Promise<T>;
}

function jsonInit(method: string, body?: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) };
}

export const knowledgeApi = {
  dashboard: () => api<DashboardStats>('/api/app/dashboard'),
  capabilities: () => api<StorageCapabilities>('/api/app/capabilities'),
  listSources: () => api<Source[]>('/api/app/sources'),
  collectText: (payload: { type: 'text' | 'markdown' | 'web'; title: string; content?: string; sourceUrl?: string }) => api<{ source: Source; item: KnowledgeItem; jobId: string | null }>('/api/app/sources', jsonInit('POST', payload)),
  uploadFile: async (file: File, title?: string) => {
    const form = new FormData();
    form.set('file', file);
    if (title) form.set('title', title);
    return api<{ source: Source; item: KnowledgeItem; jobId: string | null }>('/api/app/sources', { method: 'POST', body: form });
  },
  retrySource: (id: string) => api<{ jobId: string }>(`/api/app/sources/${id}/retry`, { method: 'POST' }),
  importLegacyContent: (payload: { projects?: unknown; about?: unknown }) => api<{ imported: boolean; alreadyImported: boolean; completedAt: string; projectCount?: number }>('/api/app/import/local-storage', jsonInit('POST', payload)),
  listItems: (params: Record<string, string | undefined> = {}) => {
    const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString();
    return api<KnowledgeItem[]>(`/api/app/items${query ? `?${query}` : ''}`);
  },
  getItem: (id: string) => api<KnowledgeItem>(`/api/app/items/${id}`),
  createItem: (payload: Partial<KnowledgeItem>) => api<KnowledgeItem>('/api/app/items', jsonInit('POST', payload)),
  updateItem: (id: string, payload: Partial<KnowledgeItem>) => api<KnowledgeItem>(`/api/app/items/${id}`, jsonInit('PATCH', payload)),
  trashItem: (id: string) => api<{ success: true }>(`/api/app/items/${id}`, { method: 'DELETE' }),
  restoreItem: (id: string) => api<KnowledgeItem>(`/api/app/items/${id}/restore`, { method: 'POST' }),
  permanentlyDeleteItem: (id: string) => api<{ success: true }>(`/api/app/items/${id}/permanent`, { method: 'DELETE' }),
  publishItem: (id: string, published: boolean) => api<KnowledgeItem>(`/api/app/items/${id}/publish`, jsonInit('POST', { published })),
  listRelations: (id: string) => api<Array<Record<string, string>>>(`/api/app/items/${id}/relations`),
  createRelation: (id: string, toItemId: string, reason: string) => api<Array<Record<string, string>>>(`/api/app/items/${id}/relations`, jsonInit('POST', { toItemId, reason })),
  listTopics: () => api<Topic[]>('/api/app/topics'),
  getTopic: (id: string) => api<{ topic: Topic; items: KnowledgeItem[] }>(`/api/app/topics/${id}`),
  createTopic: (payload: { title: string; description: string; type?: 'knowledge' | 'project' }) => api<Topic>('/api/app/topics', jsonInit('POST', payload)),
  updateTopic: (id: string, payload: Partial<Topic>) => api<Topic>(`/api/app/topics/${id}`, jsonInit('PATCH', payload)),
  listSuggestions: (itemId?: string) => api<AiSuggestionRecord[]>(`/api/app/suggestions${itemId ? `?itemId=${encodeURIComponent(itemId)}` : ''}`),
  generateSuggestion: (itemId: string) => api<{ suggestionId: string }>('/api/app/suggestions', jsonInit('POST', { itemId })),
  reviewSuggestion: (id: string, accept: boolean) => api<{ success: true }>(`/api/app/suggestions/${id}/${accept ? 'accept' : 'reject'}`, { method: 'POST' }),
  listOutputs: () => api<KnowledgeOutput[]>('/api/app/outputs'),
  getOutput: (id: string) => api<KnowledgeOutput>(`/api/app/outputs/${id}`),
  saveOutput: (payload: Partial<KnowledgeOutput> & { topicId: string }) => payload.id
    ? api<KnowledgeOutput>(`/api/app/outputs/${payload.id}`, jsonInit('PATCH', payload))
    : api<KnowledgeOutput>('/api/app/outputs', jsonInit('POST', payload)),
  generateOutput: (topicId: string, title: string) => api<KnowledgeOutput>(`/api/app/topics/${topicId}/generate-output`, jsonInit('POST', { title })),
  publishOutput: (id: string, published: boolean) => api<KnowledgeOutput>(`/api/app/outputs/${id}/publish`, jsonInit('POST', { published })),
};

export interface PublicHomePayload {
  items: PublicKnowledgeItem[];
  topics: Topic[];
  outputs: KnowledgeOutput[];
}

export const publicApi = {
  home: () => api<PublicHomePayload>('/api/public/home'),
  listItems: () => api<PublicKnowledgeItem[]>('/api/public/items'),
  getItem: (slug: string) => api<PublicKnowledgeItem>(`/api/public/items/${encodeURIComponent(slug)}`),
  listTopics: () => api<Topic[]>('/api/public/topics'),
  getTopic: (slug: string) => api<{ topic: Topic; items: PublicKnowledgeItem[] }>(`/api/public/topics/${encodeURIComponent(slug)}`),
  listOutputs: () => api<KnowledgeOutput[]>('/api/public/outputs'),
  getOutput: (slug: string) => api<KnowledgeOutput>(`/api/public/outputs/${encodeURIComponent(slug)}`),
};
