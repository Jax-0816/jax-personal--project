import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useParams } from 'react-router-dom';
import { publicApi, type KnowledgeOutput } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';

export default function PublicOutputPage() {
  const { slug = '' } = useParams(); const [output, setOutput] = useState<KnowledgeOutput | null>(null); const [error, setError] = useState<string | null>(null);
  useEffect(() => { publicApi.getOutput(slug).then(setOutput).catch((err: Error) => setError(err.message)); }, [slug]);
  if (!output) return <section className="garden-page"><AsyncState loading={!error} error={error} /></section>;
  return <article className="reading-page"><Link to="/" className="reading-back">← 返回知识花园</Link><header><div><span>专题总结</span></div><h1>{output.title}</h1><p>{output.summary}</p><time>发布于 {output.publishedAt ? new Date(output.publishedAt).toLocaleDateString('zh-CN') : ''}</time></header><div className="reading-body"><ReactMarkdown>{output.body}</ReactMarkdown></div></article>;
}
