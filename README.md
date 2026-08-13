# Jax Knowledge

一个以单人使用为主的专业个人知识库：私有知识工作台 + 可选择发布的公共知识花园。

核心闭环是：**收集原始资料 → 异步提取与 AI 建议 → 人工确认 → 关联专题 → 形成总结 → 选择发布**。任何 AI 结果都只作为建议保存，不会自动覆盖、删除或公开正式知识。

## 已实现

- `/app` 私有工作台：仪表盘、收件箱、知识库、Markdown 编辑器、专题、输出中心、回收站与设置
- 文本、Markdown 和网页收集；生产环境当前运行无 R2 免费文本版
- D1 统一保存知识、来源、专题、标签、双向关联、版本、AI 建议、任务与发布状态
- FTS5 + 中文子串回退，支持标题、正文、摘要、标签和来源检索
- Workers AI JSON Schema 建议与人工接受/拒绝
- 专题总结草稿与来源条目引用
- 公共知识、专题和总结接口；公开 DTO 强制移除来源、R2 Key、AI 记录等内部字段
- 发布/撤回、软删除/恢复、版本恢复和完整 ZIP 导出
- 3 篇旧 Markdown 笔记和 2 个项目专题的幂等迁移
- 设置页一次性、幂等导入旧版浏览器 `localStorage`
- Cloudflare Access JWT 双重校验：`/app/*` 与 `/api/app/*` 默认拒绝未授权请求

## 技术架构

- React 19 + Vite 7 + TypeScript
- Cloudflare Worker + Vite plugin
- D1（SQLite/FTS5）
- 可选私有 R2 Bucket（当前生产配置未启用）
- Workers AI JSON Mode
- Cloudflare Workflows
- Cloudflare Access
- Vitest

核心目录：

```text
src/domain/          领域类型、发布约束、公开 DTO
src/worker/          路由、Access 鉴权、D1 存储、AI 与 Workflow
src/api/             浏览器 API 客户端
src/pages/app/       私有知识工作台
src/pages/public/    公共知识花园
migrations/          D1 Schema、种子数据和旧版导入迁移
server/              仅保留的旧 Express 原型，不再由默认开发命令启动
```

## 本地开发

```bash
npm install
npm run dev
npm test
npm run build
```

首次运行或新增迁移后：

```bash
npx wrangler d1 migrations apply jax-knowledge --local
```

本地开发仅在 `127.0.0.1`/`localhost` 且 `ENVIRONMENT=development` 时绕过 Access。默认 `npm run dev` 只运行 Cloudflare/Vite；旧 Express 原型如需比对，可单独运行 `npm run dev:legacy-server`。

## Cloudflare 部署准备

部署前必须先创建三套彼此隔离的资源（development / preview / production），并将对应 ID 写入各环境配置：

1. 创建 D1 数据库并替换 `wrangler.jsonc` 中的占位 `database_id: "local"`。
2. 创建私有 R2 Bucket，绑定名保持 `KNOWLEDGE_FILES`；不要开放公共 Bucket URL。
3. 保留 AI 与 Workflow 绑定，并在目标 D1 上运行全部 migrations。
4. 为 `/app/*` 和 `/api/app/*` 创建 Cloudflare Access Self-hosted Application，只允许指定邮箱。
5. 设置 `ACCESS_AUD` 为 Access Application AUD，`ACCESS_TEAM_DOMAIN` 为 `your-team.cloudflareaccess.com`。
6. Preview 与 Production 使用不同的 D1、R2、Workflow 名称和 Access Application；不要共享内容数据。
7. 再运行 `npm run deploy`。

未配置有效 Access 声明时，远程私有页面和 API 会返回 401；公开接口只返回显式 `published` 的独立 DTO。

## 输入策略

- TXT / Markdown / HTML：直接提取文本
- 网页：校验 URL 后抓取并保留原链接；失败可手工补录
- PDF / DOCX / 图片：保留原件并尝试 Workers AI `toMarkdown`；失败进入 `needs_input`
- 音频 / 视频：首版作为附件保存，不自动转写

## 验证命令

```bash
npm test                     # 单元与契约测试
npx tsc -b --pretty false    # 类型检查
npm run build                # 生产构建
git diff --check             # 变更格式检查
```

说明：仓库中的 `wrangler.jsonc` 仍使用本地/占位资源信息，不能在未替换远程资源 ID 和 Access 变量时直接作为生产配置发布。
