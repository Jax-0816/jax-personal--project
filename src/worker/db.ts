import {
  assertPublishable,
  createSlug,
  type ContentStatus,
  type KnowledgeItem,
  type Source,
  type Topic,
  type Visibility,
} from '../domain/knowledge';
import { buildKnowledgeSearch } from './search';

interface ItemRow {
  id: string;
  title: string;
  slug: string;
  body: string;
  summary: string;
  status: ContentStatus;
  visibility: Visibility;
  source_id: string | null;
  source_url: string | null;
  r2_key: string | null;
  pinned: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  deleted_at: string | null;
}

interface SourceRow {
  id: string;
  type: Source['type'];
  title: string;
  source_url: string | null;
  r2_key: string | null;
  mime_type: string | null;
  extracted_text: string;
  status: Source['status'];
  error: string | null;
  created_at: string;
  updated_at: string;
}

interface TopicRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: Topic['type'];
  visibility: Visibility;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  item_count?: number;
}

export interface ItemInput {
  title: string;
  body: string;
  summary?: string;
  status?: ContentStatus;
  tags?: string[];
  topicIds?: string[];
  sourceId?: string | null;
  sourceUrl?: string | null;
  r2Key?: string | null;
  pinned?: boolean;
}

export interface ItemFilters {
  query?: string;
  status?: string;
  visibility?: string;
  topicId?: string;
  trash?: boolean;
  limit?: number;
}

export interface OutputRecord {
  id: string;
  topicId: string;
  title: string;
  slug: string;
  body: string;
  summary: string;
  visibility: Visibility;
  citations: string[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

const now = () => new Date().toISOString();
const id = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;

function sourceFromRow(row: SourceRow): Source {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    sourceUrl: row.source_url,
    r2Key: row.r2_key,
    mimeType: row.mime_type,
    extractedText: row.extracted_text,
    status: row.status,
    error: row.error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function hydrateItem(db: D1Database, row: ItemRow): Promise<KnowledgeItem> {
  const [tagRows, topicRows] = await Promise.all([
    db.prepare('SELECT tags.name FROM tags JOIN item_tags ON item_tags.tag_id = tags.id WHERE item_tags.item_id = ? ORDER BY tags.name').bind(row.id).all<{ name: string }>(),
    db.prepare('SELECT topic_id FROM topic_items WHERE item_id = ? ORDER BY position, topic_id').bind(row.id).all<{ topic_id: string }>(),
  ]);
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    body: row.body,
    summary: row.summary,
    status: row.status,
    visibility: row.visibility,
    sourceId: row.source_id,
    sourceUrl: row.source_url,
    r2Key: row.r2_key,
    pinned: Boolean(row.pinned),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
    deletedAt: row.deleted_at,
    tags: tagRows.results.map((tag) => tag.name),
    topicIds: topicRows.results.map((topic) => topic.topic_id),
  };
}

function topicFromRow(row: TopicRow): Topic {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    type: row.type,
    visibility: row.visibility,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
    itemCount: Number(row.item_count || 0),
  };
}

export async function listSources(db: D1Database) {
  const result = await db.prepare('SELECT * FROM sources ORDER BY created_at DESC').all<SourceRow>();
  return result.results.map(sourceFromRow);
}

export async function getSource(db: D1Database, sourceId: string) {
  const row = await db.prepare('SELECT * FROM sources WHERE id = ?').bind(sourceId).first<SourceRow>();
  if (!row) throw new Error('来源不存在');
  return sourceFromRow(row);
}

export async function createSource(db: D1Database, input: Omit<Source, 'id' | 'createdAt' | 'updatedAt'>) {
  const sourceId = id('src');
  const timestamp = now();
  await db.prepare(`INSERT INTO sources
    (id, type, title, source_url, r2_key, mime_type, extracted_text, status, error, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(sourceId, input.type, input.title, input.sourceUrl, input.r2Key, input.mimeType, input.extractedText, input.status, input.error, timestamp, timestamp).run();
  return getSource(db, sourceId);
}

export const UPDATE_SOURCE_PROCESSING_SQL = "UPDATE sources SET extracted_text = CASE WHEN ? = '' THEN extracted_text ELSE ? END, status = ?, error = ?, updated_at = ? WHERE id = ?";

export async function updateSourceProcessing(db: D1Database, sourceId: string, extractedText: string, status: Source['status'], error: string | null) {
  await db.prepare(UPDATE_SOURCE_PROCESSING_SQL)
    .bind(extractedText, extractedText, status, error, now(), sourceId).run();
}

export async function getItem(db: D1Database, itemIdOrSlug: string) {
  const row = await db.prepare('SELECT * FROM knowledge_items WHERE id = ? OR slug = ?').bind(itemIdOrSlug, itemIdOrSlug).first<ItemRow>();
  if (!row) throw new Error('知识条目不存在');
  return hydrateItem(db, row);
}

export async function listItems(db: D1Database, filters: ItemFilters = {}) {
  const conditions: string[] = [filters.trash ? 'knowledge_items.deleted_at IS NOT NULL' : 'knowledge_items.deleted_at IS NULL'];
  const bindings: unknown[] = [];
  let join = '';
  if (filters.query?.trim()) {
    const search = buildKnowledgeSearch(filters.query);
    conditions.push(search.sql);
    bindings.push(...search.bindings);
  }
  if (filters.topicId) {
    join += ' JOIN topic_items filter_topics ON filter_topics.item_id = knowledge_items.id';
    conditions.push('filter_topics.topic_id = ?');
    bindings.push(filters.topicId);
  }
  if (filters.status) {
    conditions.push('knowledge_items.status = ?');
    bindings.push(filters.status);
  }
  if (filters.visibility) {
    conditions.push('knowledge_items.visibility = ?');
    bindings.push(filters.visibility);
  }
  const limit = Math.min(Math.max(filters.limit || 100, 1), 200);
  const result = await db.prepare(`SELECT DISTINCT knowledge_items.* FROM knowledge_items${join}
    WHERE ${conditions.join(' AND ')} ORDER BY pinned DESC, updated_at DESC LIMIT ?`)
    .bind(...bindings, limit).all<ItemRow>();
  return Promise.all(result.results.map((row) => hydrateItem(db, row)));
}

async function uniqueSlug(db: D1Database, title: string, currentId?: string) {
  const base = createSlug(title);
  let candidate = base;
  for (let index = 2; index < 1000; index += 1) {
    const found = await db.prepare('SELECT id FROM knowledge_items WHERE slug = ? AND id <> ?').bind(candidate, currentId || '').first<{ id: string }>();
    if (!found) return candidate;
    candidate = `${base}-${index}`;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

async function syncTaxonomy(db: D1Database, itemId: string, tags: string[], topicIds: string[]) {
  await db.prepare('DELETE FROM item_tags WHERE item_id = ?').bind(itemId).run();
  for (const rawTag of tags) {
    const name = rawTag.trim();
    if (!name) continue;
    const tagId = `tag_${createSlug(name)}`;
    await db.prepare('INSERT OR IGNORE INTO tags (id, name, slug, created_at) VALUES (?, ?, ?, ?)').bind(tagId, name, createSlug(name), now()).run();
    await db.prepare('INSERT OR IGNORE INTO item_tags (item_id, tag_id) VALUES (?, ?)').bind(itemId, tagId).run();
  }
  await db.prepare('DELETE FROM topic_items WHERE item_id = ?').bind(itemId).run();
  for (const [position, topicId] of topicIds.entries()) {
    await db.prepare('INSERT OR IGNORE INTO topic_items (topic_id, item_id, position) VALUES (?, ?, ?)').bind(topicId, itemId, position).run();
  }
  await db.prepare(`UPDATE knowledge_search SET tags = COALESCE((
    SELECT GROUP_CONCAT(tags.name, ' ') FROM tags JOIN item_tags ON item_tags.tag_id = tags.id WHERE item_tags.item_id = ?
  ), '') WHERE item_id = ?`).bind(itemId, itemId).run();
}

export async function createItem(db: D1Database, input: ItemInput) {
  const itemId = id('item');
  const timestamp = now();
  const slug = await uniqueSlug(db, input.title);
  await db.prepare(`INSERT INTO knowledge_items
    (id, title, slug, body, summary, status, visibility, source_id, source_url, r2_key, pinned, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'private', ?, ?, ?, ?, ?, ?)`)
    .bind(itemId, input.title.trim(), slug, input.body.trim(), input.summary?.trim() || '', input.status || 'inbox', input.sourceId || null, input.sourceUrl || null, input.r2Key || null, input.pinned ? 1 : 0, timestamp, timestamp).run();
  await syncTaxonomy(db, itemId, input.tags || [], input.topicIds || []);
  return getItem(db, itemId);
}

async function snapshotVersion(db: D1Database, item: KnowledgeItem) {
  await db.prepare(`INSERT INTO content_versions
    (id, item_id, title, body, summary, status, visibility, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id('ver'), item.id, item.title, item.body, item.summary, item.status, item.visibility, now()).run();
}

export async function updateItem(db: D1Database, itemId: string, input: Partial<ItemInput>) {
  const current = await getItem(db, itemId);
  await snapshotVersion(db, current);
  const title = input.title?.trim() || current.title;
  const next = {
    title,
    slug: input.title && title !== current.title ? await uniqueSlug(db, title, current.id) : current.slug,
    body: input.body === undefined ? current.body : input.body.trim(),
    summary: input.summary === undefined ? current.summary : input.summary.trim(),
    status: input.status || current.status,
    sourceUrl: input.sourceUrl === undefined ? current.sourceUrl : input.sourceUrl,
    pinned: input.pinned === undefined ? current.pinned : input.pinned,
  };
  await db.prepare(`UPDATE knowledge_items SET title = ?, slug = ?, body = ?, summary = ?, status = ?, source_url = ?, pinned = ?, updated_at = ? WHERE id = ?`)
    .bind(next.title, next.slug, next.body, next.summary, next.status, next.sourceUrl, next.pinned ? 1 : 0, now(), current.id).run();
  await syncTaxonomy(db, current.id, input.tags || current.tags, input.topicIds || current.topicIds);
  return getItem(db, current.id);
}

export async function publishItem(db: D1Database, itemId: string, published: boolean) {
  const item = await getItem(db, itemId);
  if (published) assertPublishable(item);
  await snapshotVersion(db, item);
  await db.prepare('UPDATE knowledge_items SET visibility = ?, published_at = ?, updated_at = ? WHERE id = ?')
    .bind(published ? 'published' : 'private', published ? now() : null, now(), item.id).run();
  return getItem(db, item.id);
}

export async function softDeleteItem(db: D1Database, itemId: string) {
  await db.prepare("UPDATE knowledge_items SET deleted_at = ?, visibility = 'private', published_at = NULL, updated_at = ? WHERE id = ?")
    .bind(now(), now(), itemId).run();
}

export async function restoreItem(db: D1Database, itemId: string) {
  await db.prepare('UPDATE knowledge_items SET deleted_at = NULL, updated_at = ? WHERE id = ?').bind(now(), itemId).run();
  return getItem(db, itemId);
}

export async function permanentlyDeleteItem(db: D1Database, itemId: string) {
  await db.prepare('DELETE FROM knowledge_items WHERE id = ?').bind(itemId).run();
}

export async function listVersions(db: D1Database, itemId: string) {
  const result = await db.prepare('SELECT * FROM content_versions WHERE item_id = ? ORDER BY created_at DESC').bind(itemId).all();
  return result.results;
}

export async function restoreVersion(db: D1Database, itemId: string, versionId: string) {
  const version = await db.prepare('SELECT * FROM content_versions WHERE id = ? AND item_id = ?').bind(versionId, itemId).first<Record<string, unknown>>();
  if (!version) throw new Error('内容版本不存在');
  return updateItem(db, itemId, {
    title: String(version.title), body: String(version.body), summary: String(version.summary), status: version.status as ContentStatus,
  });
}

export async function listTopics(db: D1Database, publicOnly = false) {
  const result = await db.prepare(`SELECT topics.*, COUNT(topic_items.item_id) AS item_count FROM topics
    LEFT JOIN topic_items ON topic_items.topic_id = topics.id
    ${publicOnly ? "WHERE topics.visibility = 'published'" : ''}
    GROUP BY topics.id ORDER BY topics.updated_at DESC`).all<TopicRow>();
  return result.results.map(topicFromRow);
}

export async function getTopic(db: D1Database, topicIdOrSlug: string, publicOnly = false) {
  const row = await db.prepare(`SELECT topics.*, COUNT(topic_items.item_id) AS item_count FROM topics
    LEFT JOIN topic_items ON topic_items.topic_id = topics.id
    WHERE (topics.id = ? OR topics.slug = ?) ${publicOnly ? "AND topics.visibility = 'published'" : ''}
    GROUP BY topics.id`).bind(topicIdOrSlug, topicIdOrSlug).first<TopicRow>();
  if (!row) throw new Error('专题不存在');
  return topicFromRow(row);
}

export async function createTopic(db: D1Database, input: { title: string; description?: string; type?: Topic['type'] }) {
  const topicId = id('topic');
  const timestamp = now();
  let slug = createSlug(input.title);
  const exists = await db.prepare('SELECT id FROM topics WHERE slug = ?').bind(slug).first();
  if (exists) slug = `${slug}-${crypto.randomUUID().slice(0, 6)}`;
  await db.prepare(`INSERT INTO topics (id, title, slug, description, type, visibility, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'private', ?, ?)`)
    .bind(topicId, input.title.trim(), slug, input.description?.trim() || '', input.type || 'knowledge', timestamp, timestamp).run();
  return getTopic(db, topicId);
}

export async function updateTopic(db: D1Database, topicId: string, input: Partial<Pick<Topic, 'title' | 'description' | 'visibility'>>) {
  const current = await getTopic(db, topicId);
  const visibility = input.visibility || current.visibility;
  await db.prepare('UPDATE topics SET title = ?, description = ?, visibility = ?, published_at = ?, updated_at = ? WHERE id = ?')
    .bind(input.title?.trim() || current.title, input.description === undefined ? current.description : input.description.trim(), visibility, visibility === 'published' ? current.publishedAt || now() : null, now(), current.id).run();
  return getTopic(db, current.id);
}

export async function createRelation(db: D1Database, fromItemId: string, toItemId: string, reason: string) {
  if (fromItemId === toItemId) throw new Error('不能关联同一条知识');
  await Promise.all([getItem(db, fromItemId), getItem(db, toItemId)]);
  await db.prepare(`INSERT INTO relations (id, from_item_id, to_item_id, relation_type, reason, created_at)
    VALUES (?, ?, ?, 'related', ?, ?) ON CONFLICT(from_item_id, to_item_id) DO UPDATE SET reason = excluded.reason`)
    .bind(id('rel'), fromItemId, toItemId, reason.trim(), now()).run();
}

export async function listRelations(db: D1Database, itemId: string) {
  const result = await db.prepare(`SELECT relations.*, knowledge_items.title AS related_title,
    CASE WHEN from_item_id = ? THEN to_item_id ELSE from_item_id END AS related_item_id
    FROM relations JOIN knowledge_items ON knowledge_items.id = CASE WHEN from_item_id = ? THEN to_item_id ELSE from_item_id END
    WHERE from_item_id = ? OR to_item_id = ? ORDER BY created_at DESC`)
    .bind(itemId, itemId, itemId, itemId).all();
  return result.results;
}

export async function listSuggestions(db: D1Database, itemId?: string) {
  const result = itemId
    ? await db.prepare('SELECT * FROM ai_suggestions WHERE item_id = ? ORDER BY created_at DESC').bind(itemId).all()
    : await db.prepare('SELECT * FROM ai_suggestions ORDER BY created_at DESC').all();
  return result.results.map((row) => ({ ...row, payload: JSON.parse(String(row.payload_json)) }));
}

export async function saveSuggestion(db: D1Database, itemId: string, payload: unknown, model: string) {
  const suggestionId = id('sug');
  await db.prepare(`INSERT INTO ai_suggestions
    (id, item_id, payload_json, model, prompt_version, status, created_at) VALUES (?, ?, ?, ?, 'knowledge-v1', 'pending', ?)`)
    .bind(suggestionId, itemId, JSON.stringify(payload), model, now()).run();
  return suggestionId;
}

export async function reviewSuggestion(db: D1Database, suggestionId: string, status: 'accepted' | 'rejected') {
  const suggestion = await db.prepare('SELECT * FROM ai_suggestions WHERE id = ?').bind(suggestionId).first<Record<string, unknown>>();
  if (!suggestion) throw new Error('AI 建议不存在');
  if (status === 'accepted') {
    const payload = JSON.parse(String(suggestion.payload_json)) as { summary: string; tags: string[]; topic?: string };
    const item = await getItem(db, String(suggestion.item_id));
    let topicIds = item.topicIds;
    if (payload.topic?.trim()) {
      const existing = await db.prepare('SELECT id FROM topics WHERE title = ? COLLATE NOCASE').bind(payload.topic.trim()).first<{ id: string }>();
      const topic = existing ? { id: existing.id } : await createTopic(db, { title: payload.topic.trim() });
      topicIds = Array.from(new Set([...topicIds, topic.id]));
    }
    await updateItem(db, item.id, { summary: payload.summary, tags: payload.tags, topicIds });
  }
  await db.prepare('UPDATE ai_suggestions SET status = ?, reviewed_at = ? WHERE id = ?').bind(status, now(), suggestionId).run();
}

function outputFromRow(row: Record<string, unknown>): OutputRecord {
  return {
    id: String(row.id), topicId: String(row.topic_id), title: String(row.title), slug: String(row.slug), body: String(row.body),
    summary: String(row.summary), visibility: row.visibility as Visibility, citations: JSON.parse(String(row.citations_json || '[]')),
    createdAt: String(row.created_at), updatedAt: String(row.updated_at), publishedAt: row.published_at ? String(row.published_at) : null,
  };
}

export async function listOutputs(db: D1Database, publicOnly = false) {
  const result = await db.prepare(`SELECT * FROM outputs ${publicOnly ? "WHERE visibility = 'published'" : ''} ORDER BY updated_at DESC`).all();
  return result.results.map(outputFromRow);
}

export async function getOutput(db: D1Database, outputIdOrSlug: string, publicOnly = false) {
  const row = await db.prepare(`SELECT * FROM outputs WHERE (id = ? OR slug = ?) ${publicOnly ? "AND visibility = 'published'" : ''}`).bind(outputIdOrSlug, outputIdOrSlug).first<Record<string, unknown>>();
  if (!row) throw new Error('专题总结不存在');
  return outputFromRow(row);
}

export async function saveOutput(db: D1Database, input: { id?: string; topicId: string; title: string; body: string; summary: string; citations?: string[] }) {
  const timestamp = now();
  if (input.id) {
    await db.prepare('UPDATE outputs SET title = ?, body = ?, summary = ?, citations_json = ?, updated_at = ? WHERE id = ?')
      .bind(input.title.trim(), input.body.trim(), input.summary.trim(), JSON.stringify(input.citations || []), timestamp, input.id).run();
    return getOutput(db, input.id);
  }
  const outputId = id('out');
  let slug = createSlug(input.title);
  if (await db.prepare('SELECT id FROM outputs WHERE slug = ?').bind(slug).first()) slug = `${slug}-${crypto.randomUUID().slice(0, 6)}`;
  await db.prepare(`INSERT INTO outputs
    (id, topic_id, title, slug, body, summary, visibility, citations_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'private', ?, ?, ?)`)
    .bind(outputId, input.topicId, input.title.trim(), slug, input.body.trim(), input.summary.trim(), JSON.stringify(input.citations || []), timestamp, timestamp).run();
  return getOutput(db, outputId);
}

export async function publishOutput(db: D1Database, outputId: string, published: boolean) {
  const output = await getOutput(db, outputId);
  if (published && (!output.title.trim() || !output.summary.trim() || !output.body.trim())) throw new Error('发布前必须填写标题、摘要和正文');
  await db.prepare('UPDATE outputs SET visibility = ?, published_at = ?, updated_at = ? WHERE id = ?')
    .bind(published ? 'published' : 'private', published ? now() : null, now(), output.id).run();
  return getOutput(db, output.id);
}

export async function dashboardStats(db: D1Database) {
  const row = await db.prepare(`SELECT
    (SELECT COUNT(*) FROM knowledge_items WHERE deleted_at IS NULL) AS item_count,
    (SELECT COUNT(*) FROM knowledge_items WHERE deleted_at IS NULL AND status IN ('inbox', 'draft')) AS pending_count,
    (SELECT COUNT(*) FROM topics) AS topic_count,
    (SELECT COUNT(*) FROM outputs WHERE visibility = 'published') AS published_count,
    (SELECT COUNT(*) FROM ai_suggestions WHERE status = 'pending') AS suggestion_count`).first<Record<string, number>>();
  return row || {};
}

interface LegacyProject {
  id?: string;
  title?: string;
  tagline?: string;
  summary?: string;
}

export async function importLegacyContent(db: D1Database, payload: { projects?: unknown; about?: unknown }) {
  const completed = await db.prepare("SELECT value_json FROM settings WHERE key = 'legacy_import_completed_at'").first<{ value_json: string }>();
  if (completed) return { imported: false, alreadyImported: true, completedAt: JSON.parse(completed.value_json) as string };

  const timestamp = now();
  const projects = Array.isArray(payload.projects) ? payload.projects.filter((value): value is LegacyProject => Boolean(value && typeof value === 'object')) : [];
  for (const project of projects) {
    const title = typeof project.title === 'string' ? project.title.trim() : '';
    if (!title) continue;
    const legacyId = typeof project.id === 'string' && project.id.trim() ? project.id.trim() : `legacy-${createSlug(title)}`;
    const description = [project.tagline, project.summary].filter((value): value is string => typeof value === 'string' && Boolean(value.trim())).join('\n\n');
    const existing = await db.prepare('SELECT id FROM topics WHERE id = ?').bind(legacyId).first<{ id: string }>();
    if (existing) {
      await db.prepare("UPDATE topics SET title = ?, description = ?, type = 'project', updated_at = ? WHERE id = ?")
        .bind(title, description, timestamp, legacyId).run();
    } else {
      await createTopic(db, { title, description, type: 'project' });
    }
  }

  const statements = [
    db.prepare("INSERT INTO settings (key, value_json, updated_at) VALUES ('legacy_projects', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at")
      .bind(JSON.stringify(payload.projects ?? null), timestamp),
    db.prepare("INSERT INTO settings (key, value_json, updated_at) VALUES ('legacy_about', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at")
      .bind(JSON.stringify(payload.about ?? null), timestamp),
    db.prepare("INSERT INTO settings (key, value_json, updated_at) VALUES ('legacy_import_completed_at', ?, ?)")
      .bind(JSON.stringify(timestamp), timestamp),
  ];
  await db.batch(statements);
  return { imported: true, alreadyImported: false, completedAt: timestamp, projectCount: projects.length };
}
