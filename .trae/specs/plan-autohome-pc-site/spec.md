# 汽车之家 PC 端模仿与制作 规格说明

## Why

本项目为《高级网页设计I》三级项目，需按实验指导书的评分标准，完整实现一个 PC 端汽车资讯类网站（汽车之家模仿），并在此基础上增加基于 Supabase 的 AI 聊天能力。本次只产出规划文档，不写业务代码。

## What Changes

* 将 `frontend/` 下现有的 HOU 商城首页（`index.html`、`css/index.css`、`js/index.js`）替换为汽车之家 PC 端页面结构，保留 `js/supabase.js` 与 `fonts/` 下的 iconfont 资源。
* 数据层由 Node.js Express + MySQL 改为 **Supabase 全托管**：PostgreSQL 数据库 + RLS + Auth + Edge Functions，前端为纯静态页面，不使用 Vue/React/jQuery/Bootstrap，不使用 CDN。
* 新增 8 个前台页面、4 个后台管理页面，共 12 个 HTML 页面。
* 新增全站悬浮 AI 聊天窗（8 个前台页面共用一套组件）。
* 新增 4 个 Edge Function：AI 聊天、语音提问、AI 生成车型口碑、车型加权相似度推荐。
* 在 `profile.html`「我的」页面固定展示「后台管理」入口，链接到 `admin-index.html`。
* 更新 `README.md`、追加 `houyayue_prompt.md` 与 `hou_database.md` 记录。

## Impact

* 受影响规格：页面结构、数据模型、鉴权、AI 能力、自研算法、交付文档。
* 受影响代码：
  * `frontend/index.html`、`frontend/css/index.css`、`frontend/js/index.js`（改写）
  * 新增 `frontend/css/hou_*.css`、`frontend/js/hou_*.js`、`frontend/images/`、`frontend/fonts/`
  * 新增 `frontend/admin-*.html`、`frontend/car-*.html`、`frontend/article-*.html`、`frontend/login.html`、`frontend/register.html`、`frontend/profile.html`
  * 新增 `supabase/functions/hou-*/index.ts`
  * 新增文档：`README.md`（更新）、`hou_database.md`、`houyayue_interface.md`

## 技术约束

* 仅适配 PC 浏览器，页面主体定宽 1200px 居中，不做响应式布局。
* 原生 HTML5 + CSS3 + ES6+；Swiper、ECharts、animate.css、iconfont 全部下载到本地 `frontend/js`、`frontend/css`、`frontend/fonts`。
* 所有 CSS 类名、JS 变量/函数名、数据库表名及字段一律以 `hou_` 开头。
* 每个文件头部注释块：`姓名：侯雅月 | 学号：24001010428` / `时间：yyyy-mm-dd | 大模型：{模型名}`。
* 服务器返回的数据与错误统一输出到浏览器控制台（`console.log` / `console.error`）。
* 密钥安全：硅基流动 API Key 只存 Supabase Edge Function Secrets（`SILICONFLOW_API_KEY`），前端仅使用 Supabase anon key，绝不出现大模型密钥。

## 页面清单

前台（8 页，均含 header / main / footer 与正确 viewport）：

1. `index.html` 首页：轮播、车型分类 Tab、标签呼吸动画、Canvas 粒子背景、语音提问弹窗、页面导航区
2. `car-list.html` 车型列表：筛选、关键词搜索、分页
3. `car-detail.html` 车型详情：`URLSearchParams` 解析 id、参数展示、AI 口碑评价、算法相似车型推荐
4. `article-list.html` 资讯列表：分类筛选、分页
5. `article-detail.html` 资讯详情：正文渲染、阅读量自增
6. `login.html` 登录：正则校验、Supabase Auth 登录
7. `register.html` 注册：正则校验、Supabase Auth 注册
8. `profile.html` 个人中心：账号信息、浏览历史/搜索记录（localStorage）、**后台管理入口**、退出登录

后台（4 页，不计入前台 8 页）：

1. `admin-index.html` 仪表盘：ECharts 图表，数据来自真实统计 RPC
2. `admin-car.html` 车型管理：CRUD、搜索、分页、【AI 生成车型口碑评价】按钮
3. `admin-article.html` 资讯管理：CRUD、搜索、分页
4. `admin-user.html` 用户管理：列表、搜索、分页、禁用/启用

## 数据模型（Supabase / PostgreSQL，表名 hou\_ 前缀）

* `hou_profiles`：`id uuid`（对应 auth.users）、`hou_nickname`、`hou_phone`、`hou_role`（user/admin）、`hou_created_at`
* `hou_car`：`hou_id`、`hou_brand`、`hou_series`、`hou_price`、`hou_cover`、`hou_config jsonb`、`hou_is_hot`、`hou_car_type`（SUV/轿车/MPV）、`hou_displacement`、`hou_ai_comment text`、`hou_view_count`、`hou_create_time`
* `hou_article`：`hou_id`、`hou_title`、`hou_cover`、`hou_content`、`hou_category`、`hou_view_count`、`hou_create_time`
* `hou_chat_session`：`hou_id`、`hou_user_id`、`hou_title`、`hou_created_at`
* `hou_chat_message`：`hou_id`、`hou_session_id`、`hou_role`（user/assistant）、`hou_content`、`hou_created_at`

每张业务表预置 20 条有意义的模拟数据。所有建表、RLS、函数与 INSERT 语句按执行顺序追加到 `hou_database.md`。

## 后端能力（Supabase Edge Functions，Deno/TS）

统一返回结构：成功 `{"code":0,"message":"ok","data":...}`，未登录 `{"code":401,"message":"未登录，请登录","data":null}`。

* `hou-ai-chat`：接收用户消息，注入汽车领域 system prompt 与车型上下文，转发硅基流动 `chat/completions`（`deepseek-ai/DeepSeek-V4-Flash`），写入 `hou_chat_message`，返回回复。公开接口，匿名可用。
* `hou-ai-voice-ask`：接收 MediaRecorder 音频，转发硅基流动 `audio/transcriptions` 得到问题文本，再查询 `hou_car` 组装 prompt 调 chat，返回「识别文本 + 购车建议」。公开接口。
* `hou-ai-car-comment`：读取指定车型参数，生成含优点/缺点/适合人群的口碑评价，回填 `hou_ai_comment`。**需管理员鉴权**。
* `hou-car-recommend`：原生 JS 手写加权相似度算法，价格权重 0.5、车型类别 0.3、排量 0.2，排除自身后按 score 降序取前 4。公开接口。

统计接口由 PostgreSQL 函数 `hou_stat_overview()` 以 RPC 形式提供总车型数、总资讯数、总用户数、分类分布、近 7 日新增等真实数据。

## 鉴权方案

* 登录注册使用 Supabase Auth（邮箱 + 密码，密码由 Supabase 加密存储）。
* 前端把 session 中的 `access_token` 存入 `localStorage.hou_token`，个人中心展示账号信息。
* 后台页面加载时检查 `hou_token`，无 token 或角色非 admin 直接 `location.href = "login.html"`。
* 所有管理员 Edge Function 校验 `Authorization: Bearer <token>` 与 `app_metadata.hou_role = 'admin'`，未通过返回 `code:401`。
* RLS：`hou_car`、`hou_article` 允许匿名只读；写操作仅 `hou_role='admin'`；`hou_chat_*` 仅本人可读写。

## ADDED Requirements

### Requirement: PC 端汽车之家前台

系统 SHALL 提供 8 个前台页面，统一 header / main / footer，PC 定宽 1200px，不使用任何 CDN 资源。

#### Scenario: 首页加载

* **WHEN** 用户用 Live Server 打开 `frontend/index.html`
* **THEN** 页面展示轮播图、车型分类 Tab、热门车型卡片、资讯模块、标签呼吸动画与 Canvas 粒子背景，控制台无报错

#### Scenario: 详情页按 id 加载

* **WHEN** 用户访问 `car-detail.html?id=3`
* **THEN** 页面通过 `URLSearchParams` 读取 id 并查询该车型，禁止写死数据

### Requirement: 全站 AI 聊天窗

系统 SHALL 在 8 个前台页面右下角提供悬浮聊天按钮，展开后可与 AI 对话，消息经 `hou-ai-chat` 转发硅基流动模型。

#### Scenario: 发送消息

* **WHEN** 用户在聊天窗输入「20 万左右适合家用的 SUV」并发送
* **THEN** 对话区出现用户消息与 AI 回复，消息持久化到 `hou_chat_message`，大模型密钥不出现在浏览器网络请求中

### Requirement: 语音提问

系统 SHALL 在首页提供录音按钮，使用 `MediaRecorder` 采集音频并提交 `hou-ai-voice-ask`，返回识别文本与购车建议。

#### Scenario: 录音提问

* **WHEN** 用户授权麦克风并录制一段购车需求后点击结束
* **THEN** 页面展示识别出的文字和基于车型库的购车建议；无麦克风权限时给出明确提示

### Requirement: AI 生成车型口碑

系统 SHALL 在后台车型编辑弹窗提供【AI 生成车型口碑评价】按钮，输出优点、缺点、适合人群并回填 `hou_ai_comment`，前台详情页展示该内容。

#### Scenario: 管理员生成口碑

* **WHEN** 管理员选中车型并点击生成按钮
* **THEN** Edge Function 校验管理员 token 后生成评价并写入数据库，非管理员调用返回 `code:401`

### Requirement: 自研加权相似度推荐

系统 SHALL 在后端以手写算法计算车型相似度（价格 0.5 / 类别 0.3 / 排量 0.2），返回前 4 条相似车型。

#### Scenario: 详情页推荐

* **WHEN** 用户打开任一车型详情页
* **THEN** 页面底部展示 4 条按相似度降序排列的车型卡片，算法不调用任何大模型

### Requirement: 后台管理与鉴权

系统 SHALL 提供 4 个后台页面，图表数据来自真实统计接口，未登录访问自动跳转登录页。

#### Scenario: 未登录访问后台

* **WHEN** 清除 `hou_token` 后直接访问 `admin-index.html`
* **THEN** 立即跳转到 `login.html`，不渲染后台内容

#### Scenario: 个人中心入口

* **WHEN** 用户进入 `profile.html`
* **THEN** 页面固定展示「后台管理」链接，可跳转 `admin-index.html`

### Requirement: 工程规范与记录

系统 SHALL 遵守 `hou_` 命名前缀、文件头注释块、控制台日志输出、首页页面导航区，以及追加式记录文件。

#### Scenario: 新增页面

* **WHEN** 新增任意非 detail 页面
* **THEN** 在 `frontend/index.html` 页面导航区追加超链接入口

## MODIFIED Requirements

### Requirement: 项目技术栈

原「Node.js Express + MySQL」改为「Supabase（PostgreSQL + Auth + Edge Functions）+ 纯静态前端」。迁移原因：统一托管、便于部署与演示；RLS 替代 Express 中间件鉴权；Edge Function 承载 LLM 代理以满足密钥不落前端的要求。

### Requirement: 项目名称与文档

`README.md` 更新为「汽车之家 PC 端模仿与制作」，保留姓名、学号信息，并补充运行步骤（Supabase 项目配置、Edge Function 部署、本地 Live Server 预览）。

## REMOVED Requirements

### Requirement: HOU 优选商城首页

**Reason**: 项目主题已确定为汽车之家 PC 端模仿，旧商城首页与评分标准无关。
**Migration**: 复用其 Canvas 粒子动画与卡片交互实现，改写为汽车之家首页；`js/supabase.js` 与 `fonts/` 资源保留。

## 非目标

* 不做移动端响应式适配。
* 不实现支付、下单等电商功能。
* 不新增大模型密钥以外的任何第三方服务。
