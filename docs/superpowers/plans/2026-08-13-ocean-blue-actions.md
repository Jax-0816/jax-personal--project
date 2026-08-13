# Ocean Blue Primary Actions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将公开知识花园和私有工作台的主要操作按钮统一为壮阔、克制且清晰可读的深海蓝视觉，并部署到现有 Cloudflare Worker。

**Architecture:** 只在 `src/styles.css` 增加海洋蓝设计变量并改造既有主操作选择器，不改变 React 结构、路由或业务逻辑。公开页的次级按钮继续使用浅色描边，确保操作层级明确。

**Tech Stack:** React 19、Vite、TypeScript、CSS、Cloudflare Workers、Wrangler

## Global Constraints

- 保持现有浅色、阅读优先的视觉方向。
- 仅主操作使用深海蓝渐变；次级操作保持浅色。
- 保留键盘焦点、禁用态和减少动态效果支持。
- 不改变鉴权、D1、R2 或 API 行为。

---

### Task 1: Ocean Blue Primary Action System

**Files:**
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `.workspace-entry`、`.garden-actions a:first-child`、`.quick-capture`、`.primary-action` 现有主操作类名
- Produces: `--kb-ocean-*` 颜色变量和统一的主按钮交互状态

- [x] **Step 1: 记录当前主操作选择器及绿色背景基线**

Run: `rg -n "workspace-entry|garden-actions|quick-capture|primary-action" src/styles.css`

Expected: 四类主操作均存在，当前背景由 `--kb-green` 提供。

- [x] **Step 2: 添加海洋蓝变量并替换主操作背景**

在知识库主题变量中增加深海、海面和高光色，并将四类主操作统一为从深海蓝到亮海蓝的渐变；保留白色文字，添加细微内高光和阴影。

- [x] **Step 3: 补充 hover、focus-visible、active 和 disabled 状态**

Hover 仅轻微上浮并增强阴影；键盘焦点使用清晰的蓝色外环；按下时复位；禁用态不得触发位移。

- [x] **Step 4: 执行静态与运行验证**

Run: `git diff --check`

Expected: 无空白错误。

Run: `npm test -- --run`

Expected: 全部测试通过。

Run: `npm run build`

Expected: TypeScript 与 Vite 生产构建通过。

- [x] **Step 5: 浏览器检查公开首页**

检查桌面和移动宽度下的“进入工作台”“浏览知识库”：主按钮显示海洋蓝渐变，次级“查看专题”仍为浅色描边，文字对比清晰且布局无溢出。

### Task 2: Cloudflare Production Deployment

**Files:**
- Verify: `wrangler.jsonc`

**Interfaces:**
- Consumes: 已配置的 D1、Workers AI、Workflow 和静态资源绑定
- Produces: 新的 Cloudflare Worker 生产版本

- [x] **Step 1: 部署当前生产构建**

Run: `npx wrangler deploy`

Expected: Wrangler 返回 Worker URL 和新的 Version ID。

- [x] **Step 2: 核验线上版本配置**

Run: `npx wrangler versions view <VERSION_ID>`

Expected: 新版本为 100% 流量，静态资源、D1、AI 和 Workflow 绑定保持不变，且没有意外增加 R2 绑定。
