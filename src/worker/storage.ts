import type { KnowledgeEnv } from './env';

export function storageCapabilities(env: Pick<KnowledgeEnv, 'KNOWLEDGE_FILES'> | Record<string, never>) {
  const attachments = 'KNOWLEDGE_FILES' in env && Boolean(env.KNOWLEDGE_FILES);
  return { attachments, fileUploads: attachments, textKnowledge: true };
}

export function requireAttachmentStorage(env: KnowledgeEnv) {
  if (!env.KNOWLEDGE_FILES) throw new Error('当前为免费文本版，尚未启用文件附件存储');
  return env.KNOWLEDGE_FILES;
}
