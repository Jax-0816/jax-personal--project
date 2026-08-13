import { useState } from 'react';
import { knowledgeApi } from '../../api/knowledgeApi';

const projectsStorageKey = 'personal-universe-projects';
const aboutStorageKey = 'personal-universe-about-content';

function parseStoredValue(key: string) {
  const value = window.localStorage.getItem(key);
  if (!value) return undefined;
  return JSON.parse(value) as unknown;
}

export default function AppSettingsPage() {
  const [importState, setImportState] = useState('');
  const [importing, setImporting] = useState(false);

  const importLegacyData = async () => {
    setImporting(true);
    setImportState('');
    try {
      const projects = parseStoredValue(projectsStorageKey);
      const about = parseStoredValue(aboutStorageKey);
      if (!projects && !about) {
        setImportState('当前浏览器没有检测到旧版项目或关于页修改。');
        return;
      }
      const result = await knowledgeApi.importLegacyContent({ projects, about });
      window.localStorage.setItem('jax-knowledge-legacy-import-v1', result.completedAt);
      setImportState(result.alreadyImported ? '旧版数据此前已经导入，无需重复执行。' : `导入完成${result.projectCount ? `，同步了 ${result.projectCount} 个项目专题` : ''}。`);
    } catch (error) {
      setImportState(error instanceof Error ? error.message : '导入失败，请稍后重试。');
    } finally {
      setImporting(false);
    }
  };

  return <div className="workspace-page"><header className="workspace-heading"><div><span>SETTINGS</span><h1>设置与数据主权</h1><p>知识资产可以完整导出，不被单一平台锁定。</p></div></header><div className="settings-grid"><section><span>STORAGE</span><h2>D1 免费文本版</h2><p>D1 保存知识正文、专题、标签、关联与版本。当前未启用 R2，因此暂不支持原始文件附件。</p><strong>文本知识云端保存</strong></section><section><span>AI POLICY</span><h2>人工确认优先</h2><p>AI 只生成建议和总结草稿，不会自动公开、删除或覆盖正式知识。</p><strong>Prompt version: knowledge-v1</strong></section><section><span>ACCESS</span><h2>私有工作台</h2><p>生产环境的 `/app/*` 与 `/api/app/*` 由 Worker 身份边界保护；启用 Access 后可使用邮箱登录。</p><strong>单人私有工作台</strong></section><section><span>EXPORT</span><h2>文本备份</h2><p>导出 Markdown、JSON 元数据、专题关联和 AI 建议 ZIP；当前导出不含附件。</p><a className="primary-action" href="/api/app/export" download>下载文本备份</a></section></div><section className="migration-note"><h2>现有内容迁移</h2><p>仓库中的 3 篇 Markdown 笔记已通过幂等 D1 Migration 导入为私有知识；两个项目已迁移为 project 类型专题。若当前浏览器保存过旧版项目或关于页修改，可执行一次性导入。服务端完成标记写入后，重复点击不会重复创建内容。</p><button className="primary-action" type="button" onClick={importLegacyData} disabled={importing}>{importing ? '正在导入…' : '检测并导入浏览器旧数据'}</button>{importState ? <p role="status">{importState}</p> : null}</section></div>;
}
