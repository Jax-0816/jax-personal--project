interface AsyncStateProps {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export default function AsyncState({ loading, error, empty, emptyTitle = '暂时没有内容', emptyDescription }: AsyncStateProps) {
  if (loading) return <div className="kb-state"><span className="kb-loader" />正在读取知识库…</div>;
  if (error) return <div className="kb-state is-error"><strong>读取失败</strong><span>{error}</span></div>;
  if (empty) return <div className="kb-state"><strong>{emptyTitle}</strong>{emptyDescription ? <span>{emptyDescription}</span> : null}</div>;
  return null;
}
