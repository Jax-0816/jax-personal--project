import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { knowledgeApi, type KnowledgeOutput } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';

export default function AppOutputsPage() {
  const [outputs, setOutputs] = useState<KnowledgeOutput[]>([]); const [error, setError] = useState<string | null>(null); useEffect(() => { knowledgeApi.listOutputs().then(setOutputs).catch((err: Error) => setError(err.message)); }, []);
  return <div className="workspace-page"><header className="workspace-heading"><div><span>OUTPUTS</span><h1>输出中心</h1><p>把多条知识组织成专题总结、决策备忘录或内容大纲，再选择是否发布。</p></div></header><AsyncState error={error} empty={!outputs.length} emptyTitle="还没有总结输出" emptyDescription="进入一个专题，选择“生成总结草稿”开始。" />{outputs.length ? <div className="output-list">{outputs.map((output) => <Link key={output.id} to={`/app/outputs/${output.id}`}><div><span>{output.visibility === 'published' ? 'PUBLISHED' : 'PRIVATE DRAFT'}</span><h2>{output.title}</h2><p>{output.summary || '摘要尚未填写'}</p></div><small>{new Date(output.updatedAt).toLocaleDateString('zh-CN')} →</small></Link>)}</div> : null}</div>;
}
