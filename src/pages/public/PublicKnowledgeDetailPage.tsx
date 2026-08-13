import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useParams } from 'react-router-dom';
import { publicApi } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import type { PublicKnowledgeItem } from '../../domain/knowledge';

export default function PublicKnowledgeDetailPage() {
  const { slug = '' } = useParams();
  const [item, setItem] = useState<PublicKnowledgeItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { publicApi.getItem(slug).then(setItem).catch((err: Error) => setError(err.message)); }, [slug]);
  if (!item) return <section className="garden-page"><AsyncState loading={!error} error={error} /></section>;
  return <article className="reading-page"><Link to="/knowledge" className="reading-back">← 返回公开知识库</Link><header><div>{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><h1>{item.title}</h1><p>{item.summary}</p><time>更新于 {new Date(item.updatedAt).toLocaleDateString('zh-CN')}</time></header><div className="reading-body"><ReactMarkdown>{item.body}</ReactMarkdown></div></article>;
}
