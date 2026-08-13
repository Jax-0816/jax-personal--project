import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { publicApi } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import KnowledgeCard from '../../components/KnowledgeCard';
import type { PublicKnowledgeItem, Topic } from '../../domain/knowledge';

export default function PublicTopicDetailPage() {
  const { slug = '' } = useParams(); const [data, setData] = useState<{ topic: Topic; items: PublicKnowledgeItem[] } | null>(null); const [error, setError] = useState<string | null>(null);
  useEffect(() => { publicApi.getTopic(slug).then(setData).catch((err: Error) => setError(err.message)); }, [slug]);
  if (!data) return <section className="garden-page"><AsyncState loading={!error} error={error} /></section>;
  return <section className="garden-page"><Link to="/topics" className="reading-back">← 返回专题</Link><header className="garden-page-head"><span>Topic · {data.topic.type}</span><h1>{data.topic.title}</h1><p>{data.topic.description}</p></header><div className="knowledge-grid">{data.items.map((item) => <KnowledgeCard key={item.id} item={item} />)}</div></section>;
}
