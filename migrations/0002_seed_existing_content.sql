INSERT OR IGNORE INTO knowledge_items (
  id, title, slug, body, summary, status, visibility, source_id, source_url, r2_key,
  pinned, created_at, updated_at, published_at, deleted_at
) VALUES
(
  '20260524-个人网站-V1-应该先解决什么',
  '个人网站 V1 应该先解决什么',
  '个人网站-v1-应该先解决什么',
  '第一版不用贪大，先把身份、项目、内容入口和联系方式讲清楚。\n\n## 最小闭环\n\n1. 让别人知道你是谁、在做什么\n2. 给出可浏览的代表项目\n3. 提供持续更新的内容入口\n4. 放上可直接联系的方式\n\n## 判断标准\n\n如果一个第一次访问的人能在几分钟内理解你做过什么、擅长什么、下一步怎么联系你，V1 就成立了。',
  '第一版个人网站应优先建立身份、项目、内容与联系路径的最小闭环。',
  'organized', 'private', NULL, NULL, NULL, 0,
  '2026-05-24T00:00:00.000Z', '2026-05-24T00:00:00.000Z', NULL, NULL
),
(
  '20260524-把-AI-当成工作流而不是一次性工具',
  '把 AI 当成工作流，而不是一次性工具',
  '把-ai-当成工作流-而不是一次性工具',
  '真正改变效率的不是单次生成，而是让 AI 参与长期积累、复盘和迭代。\n\n## 可落地的方式\n\n- 用它整理灵感，而不只是写成品\n- 用它持续补齐文档和上下文\n- 用它参与修改、复盘和后续版本推进\n\n## 结果\n\n当 AI 接入的是长期流程，产出会逐步积累成资产，而不是一次对话后的临时文本。',
  'AI 应被嵌入长期整理、复盘和迭代流程，使一次性产出沉淀为可复用资产。',
  'organized', 'private', NULL, NULL, NULL, 1,
  '2026-05-24T00:00:00.000Z', '2026-05-24T00:00:00.000Z', NULL, NULL
),
(
  '20260615-创造一个内置-Hermes-agent-的-ESP32-开发板实体交互方案',
  '创造一个内置 Hermes agent 的 ESP32 开发板实体交互方案',
  'hermes-agent-esp32-实体交互方案',
  '## 关键点\n\n- 硬件不再是单纯信号收发载体，本地部署轻量化 Hermes Agent 实现自主决策\n- 交互链路：用户输入 → Agent 意图解析 → 屏幕、喇叭、舵机等外设实体反馈\n- Agent 分离线基础交互和联网复杂问答两种模式\n\n## 整体架构\n\nESP32-S3 连接按键、麦克风、屏幕、扬声器、LED 与舵机；Hermes 适配层负责调度、记忆与硬件指令映射，复杂推理由云端模型兜底。\n\n## 落地步骤\n\n1. 调试基础硬件\n2. 裁剪并移植 Hermes\n3. 打通输入、Agent 与外设输出\n4. 增加联网与记忆优化\n5. 打磨屏幕、音色和动作反馈',
  '以 ESP32-S3 为载体，将轻量 Agent 调度、短期记忆与实体反馈组合成可离线运行的交互设备。',
  'organized', 'private', NULL, NULL, NULL, 0,
  '2026-06-15T00:00:00.000Z', '2026-06-15T00:00:00.000Z', NULL, NULL
);

INSERT OR IGNORE INTO topics (
  id, title, slug, description, type, visibility, created_at, updated_at, published_at
) VALUES
('personal-universe', '个人知识与项目系统', 'personal-universe', '持续整理个人知识、私有项目与定制化成果。', 'project', 'private', '2026-01-01T00:00:00.000Z', '2026-08-12T00:00:00.000Z', NULL),
('public-projects', '公共项目与开放成果', 'public-projects', '用于整理开源工具、公共模板与可分享成果。', 'project', 'private', '2026-01-01T00:00:00.000Z', '2026-08-12T00:00:00.000Z', NULL);
