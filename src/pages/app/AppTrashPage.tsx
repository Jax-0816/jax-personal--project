import { useEffect, useState } from 'react';
import { knowledgeApi } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import type { KnowledgeItem } from '../../domain/knowledge';

export default function AppTrashPage() {
  const [items, setItems] = useState<KnowledgeItem[]>([]); const [error, setError] = useState<string | null>(null); const load = () => knowledgeApi.listItems({ trash: 'true' }).then(setItems).catch((err: Error) => setError(err.message)); useEffect(() => { void load(); }, []);
  return <div className="workspace-page"><header className="workspace-heading"><div><span>TRASH</span><h1>回收站</h1><p>移入回收站会自动撤回公开内容。永久删除不可恢复。</p></div></header><AsyncState error={error} empty={!items.length} emptyTitle="回收站是空的" />{items.length ? <div className="trash-list">{items.map((item) => <article key={item.id}><div><strong>{item.title}</strong><span>删除于 {item.deletedAt ? new Date(item.deletedAt).toLocaleString('zh-CN') : ''}</span></div><div><button onClick={() => knowledgeApi.restoreItem(item.id).then(load)}>恢复</button><button className="danger-action" onClick={() => { if (window.confirm('永久删除后无法恢复，确认继续？')) knowledgeApi.permanentlyDeleteItem(item.id).then(load); }}>永久删除</button></div></article>)}</div> : null}</div>;
}
