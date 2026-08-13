import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { knowledgeApi, type DashboardStats } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import KnowledgeCard from '../../components/KnowledgeCard';
import type { KnowledgeItem, Topic } from '../../domain/knowledge';

export default function AppDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null); const [items, setItems] = useState<KnowledgeItem[]>([]); const [topics, setTopics] = useState<Topic[]>([]); const [error, setError] = useState<string | null>(null);
  useEffect(() => { Promise.all([knowledgeApi.dashboard(), knowledgeApi.listItems(), knowledgeApi.listTopics()]).then(([s, i, t]) => { setStats(s); setItems(i); setTopics(t); }).catch((err: Error) => setError(err.message)); }, []);
  return <div className="workspace-page"><header className="workspace-heading"><div><span>OVERVIEW</span><h1>今天要整理什么？</h1><p>先把重要资料收进来，再逐步提炼成可复用的知识。</p></div><Link className="primary-action" to="/app/inbox">＋ 收集新资料</Link></header><AsyncState loading={!stats && !error} error={error} />{stats ? <><section className="stat-grid"><article><span>全部知识</span><strong>{stats.item_count}</strong><small>条长期资产</small></article><article><span>待整理</span><strong>{stats.pending_count}</strong><small>收件箱与草稿</small></article><article><span>活跃专题</span><strong>{stats.topic_count}</strong><small>条知识脉络</small></article><article><span>待审建议</span><strong>{stats.suggestion_count}</strong><small>AI 不会自动应用</small></article></section><section className="workspace-section"><div className="workspace-section-head"><div><span>Recently edited</span><h2>最近编辑</h2></div><Link to="/app/library">查看全部 →</Link></div><div className="knowledge-grid compact-grid">{items.slice(0, 3).map((item) => <KnowledgeCard key={item.id} item={item} privateMode />)}</div></section><section className="workspace-section"><div className="workspace-section-head"><div><span>Active topics</span><h2>活跃专题</h2></div><Link to="/app/topics">管理专题 →</Link></div><div className="topic-strip">{topics.slice(0, 4).map((topic) => <Link key={topic.id} to={`/app/topics/${topic.id}`}><strong>{topic.title}</strong><span>{topic.itemCount || 0} 条知识 · {topic.visibility === 'published' ? '已公开' : '私有'}</span></Link>)}</div></section></> : null}</div>;
}
