import { useEffect, useRef, useState } from 'react';
import { knowledgeApi, type StorageCapabilities } from '../../api/knowledgeApi';
import AsyncState from '../../components/AsyncState';
import type { Source } from '../../domain/knowledge';

type Mode = 'text' | 'markdown' | 'web' | 'file';

const modeLabels: Record<Mode, string> = {
  text: '粘贴文本', markdown: 'Markdown', web: '网页链接', file: '上传文件',
};

export default function AppInboxPage() {
  const [mode, setMode] = useState<Mode>('text');
  const [sources, setSources] = useState<Source[]>([]);
  const [capabilities, setCapabilities] = useState<StorageCapabilities | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = () => knowledgeApi.listSources().then(setSources).catch((err: Error) => setError(err.message));
  useEffect(() => {
    void load();
    void knowledgeApi.capabilities().then(setCapabilities).catch((err: Error) => setError(err.message));
  }, []);

  const submit = async () => {
    setSaving(true); setError(null);
    try {
      if (mode === 'file') {
        if (!file) throw new Error('请选择要上传的文件');
        await knowledgeApi.uploadFile(file, title);
      } else {
        await knowledgeApi.collectText({ type: mode, title, content, sourceUrl });
      }
      setTitle(''); setContent(''); setSourceUrl(''); setFile(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : '收集失败');
    } finally {
      setSaving(false);
    }
  };

  const modes: Mode[] = capabilities?.fileUploads ? ['text', 'markdown', 'web', 'file'] : ['text', 'markdown', 'web'];
  return <div className="workspace-page">
    <header className="workspace-heading"><div><span>INBOX</span><h1>先收集，再整理</h1><p>原始资料会先可靠保存。AI 建议需要你确认后才会进入正式知识。</p></div></header>
    {capabilities && !capabilities.fileUploads ? <p className="form-notice">当前运行免费文本版：文本、Markdown 和网页可正常使用；文件附件将在以后启用 R2 后开放。</p> : null}
    <section className="capture-panel">
      <div className="capture-tabs">{modes.map((item) => <button key={item} type="button" className={mode === item ? 'active' : ''} onClick={() => setMode(item)}>{modeLabels[item]}</button>)}</div>
      <label><span>标题</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={mode === 'web' ? '网页或文章标题' : '给这份资料一个清晰标题'} /></label>
      {mode === 'web' ? <><label><span>网页地址</span><input value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://example.com/article" /></label><label><span>手工正文（可选）</span><textarea rows={8} value={content} onChange={(event) => setContent(event.target.value)} placeholder="如果网页无法抓取，可以直接粘贴正文" /></label></> : mode === 'file' ? <button className="file-drop" type="button" onClick={() => inputRef.current?.click()}><input ref={inputRef} hidden type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} /><strong>{file ? file.name : '选择 PDF、DOCX、图片或其他资料'}</strong><span>文件先进入私有 R2，最大 100 MB</span></button> : <label><span>内容</span><textarea rows={14} value={content} onChange={(event) => setContent(event.target.value)} placeholder="粘贴重要资料、会议记录、阅读摘录或自己的思考…" /></label>}
      <div className="capture-actions"><button className="primary-action" disabled={saving} onClick={submit}>{saving ? '正在保存…' : '保存到收件箱'}</button><small>保存成功不代表 AI 建议已被应用</small></div>
      {error ? <p className="form-error">{error}</p> : null}
    </section>
    <section className="workspace-section"><div className="workspace-section-head"><div><span>Processing queue</span><h2>最近来源</h2></div></div><AsyncState empty={!sources.length} emptyTitle="收件箱还是空的" />{sources.length ? <div className="source-list">{sources.map((source) => <article key={source.id}><div><span className={`process-state is-${source.status}`}>{source.status}</span><strong>{source.title}</strong><small>{source.type} · {new Date(source.createdAt).toLocaleString('zh-CN')}</small></div><p>{source.error || source.sourceUrl || (source.extractedText ? `${source.extractedText.slice(0, 90)}…` : '等待解析')}</p>{['failed', 'needs_input'].includes(source.status) ? <button onClick={() => knowledgeApi.retrySource(source.id).then(load)}>重试处理</button> : null}</article>)}</div> : null}</section>
  </div>;
}
