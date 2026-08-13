import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import type { Topic } from '../../domain/knowledge';

export default function PublicTopicsPage() {
  const [topics, setTopics] = useState<Topic[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  useEffect(() => { publicApi.listTopics().then(setTopics).catch((err: Error) => setError(err.message)).finally(() => setLoading(false)); }, []);
  return <section className="garden-page"><header className="garden-page-head"><span>Curated topics</span><h1>专题脉络</h1><p>把分散知识聚合为长期主题，让信息不只被收藏，也能被重新理解和使用。</p></header><AsyncState loading={loading} error={error} empty={!loading && !error && !topics.length} emptyTitle="公开专题正在整理" />{topics.length ? <div className="topic-list">{topics.map((topic, index) => <Link key={topic.id} to={`/topics/${topic.slug}`}><span>{String(index + 1).padStart(2, '0')}</span><div><h2>{topic.title}</h2><p>{topic.description}</p></div><small>{topic.itemCount || 0} 条知识 →</small></Link>)}</div> : null}</section>;
}
