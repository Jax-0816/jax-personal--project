import { Link } from 'react-router-dom';
import type { KnowledgeItem, PublicKnowledgeItem } from '../domain/knowledge';

interface KnowledgeCardProps {
  item: KnowledgeItem | PublicKnowledgeItem;
  privateMode?: boolean;
}

export default function KnowledgeCard({ item, privateMode = false }: KnowledgeCardProps) {
  const href = privateMode ? `/app/library/${item.id}` : `/knowledge/${item.slug}`;
  return (
    <article className="knowledge-card">
      <div className="knowledge-card-meta">
        <span>{privateMode && 'status' in item ? item.status : 'Knowledge'}</span>
        <time>{new Date(item.updatedAt).toLocaleDateString('zh-CN')}</time>
      </div>
      <h3><Link to={href}>{item.title}</Link></h3>
      <p>{item.summary || item.body.slice(0, 110) || '这条知识仍在整理中。'}</p>
      <div className="knowledge-tags">
        {item.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}
      </div>
      <div className="knowledge-card-footer">
        {privateMode && 'visibility' in item ? <span>{item.visibility === 'published' ? '已发布' : '仅自己可见'}</span> : <span>阅读全文</span>}
        <Link to={href}>打开 →</Link>
      </div>
    </article>
  );
}
