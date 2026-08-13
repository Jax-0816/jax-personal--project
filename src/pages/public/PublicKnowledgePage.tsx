import { useEffect, useState } from 'react';
import { publicApi } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import KnowledgeCard from '../../components/KnowledgeCard';
import type { PublicKnowledgeItem } from '../../domain/knowledge';

export default function PublicKnowledgePage() {
  const [items, setItems] = useState<PublicKnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { publicApi.listItems().then(setItems).catch((err: Error) => setError(err.message)).finally(() => setLoading(false)); }, []);
  return <section className="garden-page"><header className="garden-page-head"><span>Public knowledge</span><h1>公开知识库</h1><p>经过整理、校对并明确发布的知识卡片。重要原始资料与内部笔记始终保持私有。</p></header><AsyncState loading={loading} error={error} empty={!loading && !error && !items.length} emptyTitle="还没有公开知识" />{items.length ? <div className="knowledge-grid">{items.map((item) => <KnowledgeCard key={item.id} item={item} />)}</div> : null}</section>;
}
