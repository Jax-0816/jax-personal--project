import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { knowledgeApi } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import type { Topic } from '../../domain/knowledge';

export default function AppTopicsPage() {
  const [topics, setTopics] = useState<Topic[]>([]); const [title, setTitle] = useState(''); const [description, setDescription] = useState(''); const [error, setError] = useState<string | null>(null); const load = () => knowledgeApi.listTopics().then(setTopics).catch((err: Error) => setError(err.message)); useEffect(() => { void load(); }, []);
  return <div className="workspace-page"><header className="workspace-heading"><div><span>TOPICS</span><h1>专题</h1><p>专题承载长期主题，项目只是专题的一种类型。</p></div></header><section className="inline-create"><div><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="新专题名称" /><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="一句话说明专题边界" /></div><button className="primary-action" onClick={async () => { if (!title.trim()) return; await knowledgeApi.createTopic({ title, description }); setTitle(''); setDescription(''); load(); }}>创建专题</button></section><AsyncState error={error} empty={!topics.length} emptyTitle="还没有专题" />{topics.length ? <div className="private-topic-grid">{topics.map((topic) => <Link key={topic.id} to={`/app/topics/${topic.id}`}><span>{topic.type === 'project' ? 'PROJECT' : 'TOPIC'}</span><h2>{topic.title}</h2><p>{topic.description}</p><small>{topic.itemCount || 0} 条知识 · {topic.visibility === 'published' ? '已公开' : '仅自己可见'}</small></Link>)}</div> : null}</div>;
}
