# Knowledge Base Roadmap

## 首版已完成

- [x] Worker 路由、领域服务、D1/R2 存储与 Access 鉴权拆分
- [x] D1 Schema、FTS5、3 篇 Markdown 和 2 个项目专题迁移
- [x] 私有工作台、收件箱、知识编辑器、专题、输出、回收站和设置
- [x] 文本/Markdown/网页/文件来源保存和 Workflow 处理状态
- [x] Workers AI 结构化建议、审核应用与专题总结草稿
- [x] 中文全文检索回退、标签/专题/状态筛选
- [x] 公共知识花园、独立公开 DTO、发布与即时撤回
- [x] ZIP 完整导出与浏览器旧数据幂等导入
- [x] Vitest、类型检查、D1 本地迁移、构建和浏览器闭环验收

## 上线前必须完成（需要真实 Cloudflare 账户资源）

- [ ] 创建 development / preview / production 三套 D1、R2、Workflow
- [ ] 把各环境真实 D1 ID 和 R2 名称写入部署配置
- [ ] 创建 Cloudflare Access Application，并配置授权邮箱、AUD 和 Team Domain
- [ ] 在 preview/production D1 运行全部 migration
- [ ] 使用真实 PDF、DOCX、图片和网页验证远程 `AI.toMarkdown`
- [ ] 在 preview 环境完成一次 Access 登录、附件鉴权和远程 Workflow 重试验收

## 后续增强（不进入首版）

- [ ] Vectorize 语义搜索与引用式知识问答
- [ ] 浏览器收藏扩展和移动端快捷收集
- [ ] 音视频转写、OCR 批处理和批量导入
- [ ] 孤立条目、重复内容和长期未整理资料诊断
- [ ] 多用户协作、评论、细粒度分享权限与公开订阅
