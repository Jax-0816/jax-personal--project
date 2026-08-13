import { normalizeAiSuggestion, type AiSuggestionPayload, type KnowledgeItem } from '../domain/knowledge';
import type { KnowledgeEnv } from './env';
import { getItem, listItems, saveSuggestion, saveOutput, updateSourceProcessing } from './db';
import { requireAttachmentStorage } from './storage';

export const AI_MODEL = '@cf/zai-org/glm-4.7-flash';

const suggestionSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    keyPoints: { type: 'array', items: { type: 'string' } },
    tags: { type: 'array', items: { type: 'string' } },
    topic: { type: 'string' },
    relations: {
      type: 'array',
      items: {
        type: 'object',
        properties: { itemId: { type: 'string' }, reason: { type: 'string' } },
        required: ['itemId', 'reason'],
      },
    },
  },
  required: ['summary', 'keyPoints', 'tags', 'topic', 'relations'],
};

function parseModelResponse(response: unknown): unknown {
  if (response && typeof response === 'object' && 'response' in response) {
    const text = (response as { response?: unknown }).response;
    if (typeof text === 'string') return JSON.parse(text);
  }
  return response;
}

export async function generateSuggestion(env: KnowledgeEnv, item: KnowledgeItem): Promise<AiSuggestionPayload> {
  const candidates = (await listItems(env.DB, { status: 'organized', limit: 30 }))
    .filter((candidate) => candidate.id !== item.id)
    .map((candidate) => ({ id: candidate.id, title: candidate.title, summary: candidate.summary }));
  const response = await env.AI.run(AI_MODEL, {
    messages: [
      {
        role: 'system',
        content: '你是个人知识库整理助手。只依据输入生成简洁中文建议；不要虚构来源。返回符合 JSON Schema 的对象。',
      },
      {
        role: 'user',
        content: JSON.stringify({
          task: '生成摘要、3-7 条关键要点、2-6 个标签、一个专题建议，并从候选知识中找出最多 3 条真正相关的条目。',
          item: { id: item.id, title: item.title, body: item.body.slice(0, 24000) },
          relationCandidates: candidates,
        }),
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'knowledge_suggestion', schema: suggestionSchema, strict: true },
    },
    temperature: 0.2,
    max_tokens: 1800,
  });
  return normalizeAiSuggestion(parseModelResponse(response));
}

export async function generateAndSaveSuggestion(env: KnowledgeEnv, itemId: string) {
  const item = await getItem(env.DB, itemId);
  const payload = await generateSuggestion(env, item);
  const suggestionId = await saveSuggestion(env.DB, item.id, payload, AI_MODEL);
  return { suggestionId, payload };
}

export async function generateTopicOutput(env: KnowledgeEnv, topicId: string, title: string) {
  const items = await listItems(env.DB, { topicId, limit: 100 });
  if (!items.length) throw new Error('专题中没有可用于总结的知识条目');
  const response = await env.AI.run(AI_MODEL, {
    messages: [
      { role: 'system', content: '你是专题编辑。根据给定知识条目生成结构清晰的 Markdown 总结。所有核心结论用 [来源:item-id] 标记来源，不得引入输入外事实。' },
      { role: 'user', content: JSON.stringify({ title, items: items.map((item) => ({ id: item.id, title: item.title, summary: item.summary, body: item.body.slice(0, 8000) })) }) },
    ],
    temperature: 0.2,
    max_tokens: 4000,
  });
  const body = response && typeof response === 'object' && 'response' in response ? String(response.response || '') : '';
  if (!body.trim()) throw new Error('AI 未生成有效专题总结');
  return saveOutput(env.DB, {
    topicId,
    title,
    summary: items.map((item) => item.summary).filter(Boolean).slice(0, 3).join('；'),
    body,
    citations: items.map((item) => item.id),
  });
}

export async function extractSourceText(env: KnowledgeEnv, sourceId: string, itemId: string) {
  const source = await env.DB.prepare('SELECT * FROM sources WHERE id = ?').bind(sourceId).first<Record<string, unknown>>();
  if (!source) throw new Error('来源不存在');
  let text = String(source.extracted_text || '');

  if (!text && source.source_url) {
    const response = await fetch(String(source.source_url), { headers: { 'User-Agent': 'JaxKnowledgeBot/1.0' } });
    if (!response.ok) throw new Error(`网页抓取失败（${response.status}）`);
    const html = await response.text();
    const converted = await env.AI.toMarkdown({ name: String(source.title), blob: new Blob([html], { type: 'text/html' }) });
    if (converted.format === 'error') throw new Error(converted.error);
    text = converted.data;
  } else if (!text && source.r2_key) {
    const object = await requireAttachmentStorage(env).get(String(source.r2_key));
    if (!object) throw new Error('原始文件不存在');
    const converted = await env.AI.toMarkdown({
      name: String(source.title),
      blob: new Blob([await object.arrayBuffer()], { type: String(source.mime_type || 'application/octet-stream') }),
    });
    if (converted.format === 'error') throw new Error(converted.error);
    text = converted.data;
  }

  if (!text.trim()) throw new Error('无法提取正文，请手工补录');
  await updateSourceProcessing(env.DB, sourceId, text, 'ready', null);
  await env.DB.prepare("UPDATE knowledge_items SET body = ?, status = 'draft', updated_at = ? WHERE id = ?")
    .bind(text, new Date().toISOString(), itemId).run();
  return text;
}
