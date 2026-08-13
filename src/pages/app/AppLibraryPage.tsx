import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { knowledgeApi } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import KnowledgeCard from '../../components/KnowledgeCard';
import type { KnowledgeItem } from '../../domain/knowledge';

export default function AppLibraryPage() {
  const [items, setItems] = useState<KnowledgeItem[]>([]); const [query, setQuery] = useState(''); const [status, setStatus] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const load = () => { setLoading(true); knowledgeApi.listItems({ q: query || undefined, status: status || undefined }).then(setItems).catch((err: Error) => setError(err.message)).finally(() => setLoading(false)); }; useEffect(load, [status]);
  return <div className="workspace-page"><header className="workspace-heading"><div><span>LIBRARY</span><h1>知识库</h1><p>检索标题、正文、摘要、标签和来源，把孤立内容连接起来。</p></div><Link className="primary-action" to="/app/library/new">＋ 新建知识</Link></header><div className="library-toolbar"><form onSubmit={(event) => { event.preventDefault(); load(); }}><input aria-label="搜索知识库" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索知识、标签或来源…" /><button>搜索</button></form><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="按整理状态筛选"><option value="">全部状态</option><option value="inbox">收件箱</option><option value="draft">草稿</option><option value="organized">已整理</option><option value="archived">已归档</option></select></div><AsyncState loading={loading} error={error} empty={!loading && !error && !items.length} emptyTitle="没有匹配的知识" />{items.length ? <div className="knowledge-grid">{items.map((item) => <KnowledgeCard key={item.id} item={item} privateMode />)}</div> : null}</div>;
}
