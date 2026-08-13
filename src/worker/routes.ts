import { zipSync, strToU8 } from 'fflate';
import { toPublicKnowledgeItem, toPublicKnowledgeItems, validateSourceUrl } from '../domain/knowledge';
import type { KnowledgeEnv } from './env';
import { bodyAsObject, errorResponse, json } from './http';
import {
  createItem,
  createRelation,
  createSource,
  createTopic,
  dashboardStats,
  getItem,
  getOutput,
  getSource,
  getTopic,
  importLegacyContent,
  listItems,
  listOutputs,
  listRelations,
  listSources,
  listSuggestions,
  listTopics,
  listVersions,
  permanentlyDeleteItem,
  publishItem,
  publishOutput,
  restoreItem,
  restoreVersion,
  reviewSuggestion,
  saveOutput,
  softDeleteItem,
  updateItem,
  updateSourceProcessing,
  updateTopic,
} from './db';
import { extractSourceText, generateAndSaveSuggestion, generateTopicOutput } from './ai';
import { requireAttachmentStorage, storageCapabilities } from './storage';

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function textArray(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}

async function startProcessing(env: KnowledgeEnv, sourceId: string, itemId: string) {
  const jobId = `job_${crypto.randomUUID()}`;
  const timestamp = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO processing_jobs
    (id, source_id, item_id, job_type, status, attempts, created_at, updated_at)
    VALUES (?, ?, ?, 'source-processing', 'pending', 0, ?, ?)`)
    .bind(jobId, sourceId, itemId, timestamp, timestamp).run();
  if (env.PROCESS_SOURCE) {
    try {
      const instance = await env.PROCESS_SOURCE.create({ params: { sourceId, itemId } });
      await env.DB.prepare('UPDATE processing_jobs SET workflow_instance_id = ? WHERE id = ?').bind(instance.id, jobId).run();
    } catch (error) {
      const message = error instanceof Error ? error.message : '异步任务启动失败';
      await env.DB.prepare("UPDATE processing_jobs SET status = 'failed', error = ?, attempts = attempts + 1, updated_at = ? WHERE id = ?")
        .bind(message, new Date().toISOString(), jobId).run();
      await updateSourceProcessing(env.DB, sourceId, '', 'failed', message);
    }
  } else {
    try {
      await extractSourceText(env, sourceId, itemId);
      await generateAndSaveSuggestion(env, itemId);
      await env.DB.prepare("UPDATE processing_jobs SET status = 'ready', updated_at = ? WHERE id = ?").bind(new Date().toISOString(), jobId).run();
    } catch (error) {
      const message = error instanceof Error ? error.message : '处理失败';
      await updateSourceProcessing(env.DB, sourceId, '', message.includes('手工补录') ? 'needs_input' : 'failed', message);
      await env.DB.prepare("UPDATE processing_jobs SET status = ?, error = ?, attempts = attempts + 1, updated_at = ? WHERE id = ?")
        .bind(message.includes('手工补录') ? 'needs_input' : 'failed', message, new Date().toISOString(), jobId).run();
    }
  }
  return jobId;
}

async function createSourceFromJson(request: Request, env: KnowledgeEnv) {
  const body = await bodyAsObject(request);
  const kind = text(body.type) || 'text';
  const title = text(body.title) || '未命名资料';
  const content = text(body.content);
  const sourceUrl = kind === 'web' ? validateSourceUrl(text(body.sourceUrl)) : null;
  if (!content && !sourceUrl) throw new Error('必须提供文本内容或网页地址');
  const source = await createSource(env.DB, {
    type: kind === 'markdown' ? 'markdown' : kind === 'web' ? 'web' : 'text',
    title,
    sourceUrl,
    r2Key: null,
    mimeType: content ? 'text/markdown' : 'text/html',
    extractedText: content,
    status: content ? 'ready' : 'pending',
    error: null,
  });
  const item = await createItem(env.DB, {
    title,
    body: content,
    status: content ? 'draft' : 'inbox',
    sourceId: source.id,
    sourceUrl,
  });
  const jobId = await startProcessing(env, source.id, item.id);
  return json({ source, item, jobId }, { status: 201 });
}

function sourceTypeFromFile(file: File) {
  if (file.type.startsWith('image/')) return 'image' as const;
  if (file.type.startsWith('audio/')) return 'audio' as const;
  if (file.type.startsWith('video/')) return 'video' as const;
  return 'file' as const;
}

async function createSourceFromFile(request: Request, env: KnowledgeEnv) {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) throw new Error('必须选择文件');
  if (file.size > 100 * 1024 * 1024) throw new Error('首版单个文件不能超过 100 MB');
  const sourceId = `src_${crypto.randomUUID()}`;
  const r2Key = `private/sources/${sourceId}/${file.name.replace(/[\\/]/g, '-')}`;
  const attachmentStorage = requireAttachmentStorage(env);
  await attachmentStorage.put(r2Key, file.stream(), {
    httpMetadata: { contentType: file.type || 'application/octet-stream' },
    customMetadata: { originalName: file.name },
  });
  const isText = file.type.startsWith('text/') || /\.(md|markdown|txt|json|html)$/i.test(file.name);
  const extractedText = isText ? await file.text() : '';
  const source = await createSource(env.DB, {
    type: sourceTypeFromFile(file),
    title: text(form.get('title')) || file.name,
    sourceUrl: null,
    r2Key,
    mimeType: file.type || 'application/octet-stream',
    extractedText,
    status: extractedText ? 'ready' : 'pending',
    error: null,
  });
  const item = await createItem(env.DB, {
    title: source.title,
    body: extractedText,
    status: extractedText ? 'draft' : 'inbox',
    sourceId: source.id,
    r2Key,
  });
  const jobId = await startProcessing(env, source.id, item.id);
  return json({ source, item, jobId }, { status: 201 });
}

async function exportKnowledge(env: KnowledgeEnv) {
  const [items, topics, outputs, sources, relations, suggestions] = await Promise.all([
    listItems(env.DB, { limit: 200 }),
    listTopics(env.DB),
    listOutputs(env.DB),
    listSources(env.DB),
    env.DB.prepare('SELECT * FROM relations ORDER BY created_at').all(),
    listSuggestions(env.DB),
  ]);
  const archive: Record<string, Uint8Array> = {};
  archive['README.md'] = strToU8(`# Jax 知识库导出\n\n导出时间：${new Date().toISOString()}\n\n- 知识条目：${items.length}\n- 专题：${topics.length}\n- 总结输出：${outputs.length}\n- 原始来源：${sources.length}\n`);
  archive['metadata/knowledge.json'] = strToU8(JSON.stringify({ items, topics, outputs, sources, relations: relations.results, suggestions }, null, 2));
  for (const item of items) archive[`knowledge/${item.slug}.md`] = strToU8(`# ${item.title}\n\n${item.summary ? `> ${item.summary}\n\n` : ''}${item.body}\n`);
  for (const output of outputs) archive[`outputs/${output.slug}.md`] = strToU8(`# ${output.title}\n\n${output.body}\n`);
  for (const source of sources) {
    if (!source.r2Key) continue;
    const object = await requireAttachmentStorage(env).get(source.r2Key);
    if (object) archive[`attachments/${source.id}-${source.title.replace(/[\\/]/g, '-')}`] = new Uint8Array(await object.arrayBuffer());
  }
  return new Response(zipSync(archive, { level: 6 }).buffer as ArrayBuffer, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="jax-knowledge-${new Date().toISOString().slice(0, 10)}.zip"`,
      'Cache-Control': 'no-store',
    },
  });
}

export async function handlePrivateApi(request: Request, env: KnowledgeEnv) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/app\/?/, '');
  const segments = path.split('/').filter(Boolean);
  const [resource, resourceId, action] = segments;
  try {
    if (resource === 'dashboard' && request.method === 'GET') return json(await dashboardStats(env.DB));
    if (resource === 'capabilities' && request.method === 'GET') return json(storageCapabilities(env));

    if (resource === 'import' && resourceId === 'local-storage' && request.method === 'POST') {
      const body = await bodyAsObject(request);
      return json(await importLegacyContent(env.DB, { projects: body.projects, about: body.about }));
    }

    if (resource === 'sources') {
      if (!resourceId && request.method === 'GET') return json(await listSources(env.DB));
      if (!resourceId && request.method === 'POST') return request.headers.get('content-type')?.includes('multipart/form-data')
        ? createSourceFromFile(request, env)
        : createSourceFromJson(request, env);
      if (resourceId && action === 'file' && request.method === 'GET') {
        const source = await getSource(env.DB, resourceId);
        if (!source.r2Key) throw new Error('来源没有原始文件');
        const object = await requireAttachmentStorage(env).get(source.r2Key);
        if (!object) throw new Error('原始文件不存在');
        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(source.title)}`);
        headers.set('Cache-Control', 'private, no-store');
        return new Response(object.body, { headers });
      }
      if (resourceId && action === 'retry' && request.method === 'POST') {
        const item = await env.DB.prepare('SELECT id FROM knowledge_items WHERE source_id = ?').bind(resourceId).first<{ id: string }>();
        if (!item) throw new Error('来源关联的知识条目不存在');
        return json({ jobId: await startProcessing(env, resourceId, item.id) }, { status: 202 });
      }
    }

    if (resource === 'items') {
      if (!resourceId && request.method === 'GET') return json(await listItems(env.DB, {
        query: url.searchParams.get('q') || undefined,
        status: url.searchParams.get('status') || undefined,
        visibility: url.searchParams.get('visibility') || undefined,
        topicId: url.searchParams.get('topicId') || undefined,
        trash: url.searchParams.get('trash') === 'true',
      }));
      if (!resourceId && request.method === 'POST') {
        const body = await bodyAsObject(request);
        return json(await createItem(env.DB, { title: text(body.title), body: text(body.body), summary: text(body.summary), status: text(body.status) as never || 'draft', tags: textArray(body.tags), topicIds: textArray(body.topicIds) }), { status: 201 });
      }
      if (resourceId && !action && request.method === 'GET') return json(await getItem(env.DB, resourceId));
      if (resourceId && !action && request.method === 'PATCH') {
        const body = await bodyAsObject(request);
        return json(await updateItem(env.DB, resourceId, {
          title: typeof body.title === 'string' ? body.title : undefined,
          body: typeof body.body === 'string' ? body.body : undefined,
          summary: typeof body.summary === 'string' ? body.summary : undefined,
          status: typeof body.status === 'string' ? body.status as never : undefined,
          sourceUrl: typeof body.sourceUrl === 'string' ? body.sourceUrl : undefined,
          tags: Array.isArray(body.tags) ? textArray(body.tags) : undefined,
          topicIds: Array.isArray(body.topicIds) ? textArray(body.topicIds) : undefined,
          pinned: typeof body.pinned === 'boolean' ? body.pinned : undefined,
        }));
      }
      if (resourceId && !action && request.method === 'DELETE') {
        await softDeleteItem(env.DB, resourceId);
        return json({ success: true });
      }
      if (resourceId && action === 'restore' && request.method === 'POST') return json(await restoreItem(env.DB, resourceId));
      if (resourceId && action === 'permanent' && request.method === 'DELETE') {
        await permanentlyDeleteItem(env.DB, resourceId);
        return json({ success: true });
      }
      if (resourceId && action === 'publish' && request.method === 'POST') {
        const body = await bodyAsObject(request);
        return json(await publishItem(env.DB, resourceId, body.published !== false));
      }
      if (resourceId && action === 'versions' && request.method === 'GET') return json(await listVersions(env.DB, resourceId));
      if (resourceId && action === 'versions' && segments[3] && segments[4] === 'restore' && request.method === 'POST') return json(await restoreVersion(env.DB, resourceId, segments[3]));
      if (resourceId && action === 'relations' && request.method === 'GET') return json(await listRelations(env.DB, resourceId));
      if (resourceId && action === 'relations' && request.method === 'POST') {
        const body = await bodyAsObject(request);
        await createRelation(env.DB, resourceId, text(body.toItemId), text(body.reason));
        return json(await listRelations(env.DB, resourceId), { status: 201 });
      }
    }

    if (resource === 'topics') {
      if (!resourceId && request.method === 'GET') return json(await listTopics(env.DB));
      if (!resourceId && request.method === 'POST') {
        const body = await bodyAsObject(request);
        return json(await createTopic(env.DB, { title: text(body.title), description: text(body.description), type: text(body.type) === 'project' ? 'project' : 'knowledge' }), { status: 201 });
      }
      if (resourceId && !action && request.method === 'GET') return json({ topic: await getTopic(env.DB, resourceId), items: await listItems(env.DB, { topicId: resourceId }) });
      if (resourceId && !action && request.method === 'PATCH') {
        const body = await bodyAsObject(request);
        return json(await updateTopic(env.DB, resourceId, {
          title: typeof body.title === 'string' ? body.title : undefined,
          description: typeof body.description === 'string' ? body.description : undefined,
          visibility: body.visibility === 'published' ? 'published' : body.visibility === 'private' ? 'private' : undefined,
        }));
      }
      if (resourceId && action === 'generate-output' && request.method === 'POST') {
        const body = await bodyAsObject(request);
        return json(await generateTopicOutput(env, resourceId, text(body.title) || '专题总结'), { status: 201 });
      }
    }

    if (resource === 'suggestions') {
      if (!resourceId && request.method === 'GET') return json(await listSuggestions(env.DB, url.searchParams.get('itemId') || undefined));
      if (!resourceId && request.method === 'POST') {
        const body = await bodyAsObject(request);
        return json(await generateAndSaveSuggestion(env, text(body.itemId)), { status: 201 });
      }
      if (resourceId && (action === 'accept' || action === 'reject') && request.method === 'POST') {
        await reviewSuggestion(env.DB, resourceId, action === 'accept' ? 'accepted' : 'rejected');
        return json({ success: true });
      }
    }

    if (resource === 'outputs') {
      if (!resourceId && request.method === 'GET') return json(await listOutputs(env.DB));
      if (!resourceId && request.method === 'POST') {
        const body = await bodyAsObject(request);
        return json(await saveOutput(env.DB, { topicId: text(body.topicId), title: text(body.title), body: text(body.body), summary: text(body.summary), citations: textArray(body.citations) }), { status: 201 });
      }
      if (resourceId && !action && request.method === 'GET') return json(await getOutput(env.DB, resourceId));
      if (resourceId && !action && request.method === 'PATCH') {
        const body = await bodyAsObject(request);
        const current = await getOutput(env.DB, resourceId);
        return json(await saveOutput(env.DB, { id: current.id, topicId: current.topicId, title: text(body.title) || current.title, body: typeof body.body === 'string' ? body.body : current.body, summary: typeof body.summary === 'string' ? body.summary : current.summary, citations: Array.isArray(body.citations) ? textArray(body.citations) : current.citations }));
      }
      if (resourceId && action === 'publish' && request.method === 'POST') {
        const body = await bodyAsObject(request);
        return json(await publishOutput(env.DB, resourceId, body.published !== false));
      }
    }

    if (resource === 'search' && request.method === 'GET') return json(await listItems(env.DB, { query: url.searchParams.get('q') || undefined, status: url.searchParams.get('status') || undefined, topicId: url.searchParams.get('topicId') || undefined }));
    if (resource === 'export' && request.method === 'GET') return exportKnowledge(env);
    return json({ error: 'Private API not found' }, { status: 404 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handlePublicApi(request: Request, env: KnowledgeEnv) {
  const url = new URL(request.url);
  const segments = url.pathname.replace(/^\/api\/public\/?/, '').split('/').filter(Boolean);
  const [resource, resourceId] = segments;
  try {
    if (resource === 'items') {
      if (!resourceId) return json(toPublicKnowledgeItems(await listItems(env.DB, { visibility: 'published', limit: 100 })));
      const item = await getItem(env.DB, resourceId);
      if (item.visibility !== 'published' || item.deletedAt) throw new Error('知识条目不存在');
      return json(toPublicKnowledgeItem(item));
    }
    if (resource === 'topics') {
      if (!resourceId) return json(await listTopics(env.DB, true));
      const topic = await getTopic(env.DB, resourceId, true);
      return json({ topic, items: toPublicKnowledgeItems(await listItems(env.DB, { topicId: topic.id, visibility: 'published' })) });
    }
    if (resource === 'outputs') {
      if (!resourceId) return json(await listOutputs(env.DB, true));
      return json(await getOutput(env.DB, resourceId, true));
    }
    if (resource === 'home') {
      const [items, topics, outputs] = await Promise.all([listItems(env.DB, { visibility: 'published', limit: 6 }), listTopics(env.DB, true), listOutputs(env.DB, true)]);
      return json({ items: toPublicKnowledgeItems(items), topics: topics.slice(0, 6), outputs: outputs.slice(0, 4) });
    }
    return json({ error: 'Public API not found' }, { status: 404 });
  } catch (error) {
    return errorResponse(error);
  }
}
