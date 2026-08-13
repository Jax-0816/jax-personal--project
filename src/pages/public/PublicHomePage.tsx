import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi, type PublicHomePayload } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import KnowledgeCard from '../../components/KnowledgeCard';

export default function PublicHomePage() {
  const [data, setData] = useState<PublicHomePayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { publicApi.home().then(setData).catch((err: Error) => setError(err.message)); }, []);

  return (
    <>
      <section className="garden-hero">
        <div className="garden-hero-copy">
          <p className="garden-kicker">PERSONAL KNOWLEDGE GARDEN · 2026</p>
          <h1>把重要信息，<br />整理成能反复使用的知识。</h1>
          <p>这里记录我对 AI 工作流、产品实践、内容系统与长期学习的整理。每篇内容都来自真实资料、持续修订，并保留清晰的专题脉络。</p>
          <div className="garden-actions"><Link to="/knowledge">浏览知识库</Link><Link to="/topics">查看专题</Link></div>
        </div>
        <div className="garden-manifesto">
          <span>Knowledge loop</span>
          <ol><li>Collect <small>收集可信资料</small></li><li>Connect <small>建立知识关联</small></li><li>Synthesize <small>形成专题总结</small></li><li>Publish <small>选择性公开</small></li></ol>
        </div>
      </section>

      <AsyncState loading={!data && !error} error={error} />
      {data ? (
        <>
          <section className="garden-section">
            <div className="garden-section-head"><div><span>Featured topics</span><h2>正在生长的专题</h2></div><Link to="/topics">全部专题 →</Link></div>
            {data.topics.length ? <div className="topic-grid">{data.topics.slice(0, 3).map((topic, index) => <Link key={topic.id} to={`/topics/${topic.slug}`} className="topic-feature"><span>0{index + 1}</span><h3>{topic.title}</h3><p>{topic.description}</p><small>{topic.itemCount || 0} 条知识</small></Link>)}</div> : <AsyncState empty emptyTitle="公开专题正在整理" emptyDescription="私有工作台中的内容只有确认发布后才会出现在这里。" />}
          </section>
          <section className="garden-section">
            <div className="garden-section-head"><div><span>Recent knowledge</span><h2>最近公开知识</h2></div><Link to="/knowledge">进入知识库 →</Link></div>
            {data.items.length ? <div className="knowledge-grid">{data.items.map((item) => <KnowledgeCard key={item.id} item={item} />)}</div> : <AsyncState empty emptyTitle="还没有公开知识" emptyDescription="现有迁移内容默认保持私有，确保不会意外暴露。" />}
          </section>
          {data.outputs.length ? <section className="garden-section garden-outputs"><div className="garden-section-head"><div><span>Long-form synthesis</span><h2>专题总结</h2></div></div>{data.outputs.map((output) => <Link key={output.id} to={`/outputs/${output.slug}`}><span>{output.summary}</span><strong>{output.title}</strong><small>阅读总结 →</small></Link>)}</section> : null}
        </>
      ) : null}
    </>
  );
}
