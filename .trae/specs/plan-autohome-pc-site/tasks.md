# 任务清单

- [x] Task 1: 项目骨架与本地静态资源
  - [x] SubTask 1.1: 清理 HOU 商城首页内容，保留 `js/supabase.js` 与 `fonts/` 的 iconfont
  - [x] SubTask 1.2: 下载 Swiper、ECharts、animate.css 到 `frontend/js`、`frontend/css`，确认无 CDN 引用
  - [x] SubTask 1.3: 建立全局样式 `css/hou_common.css`（PC 定宽 1200px、header/main/footer 布局、`hou_` 前缀变量）
  - [x] SubTask 1.4: 建立 `js/hou_common.js`（Supabase 客户端初始化、请求封装、token 读写与拦截、console 日志）

- [x] Task 2: Supabase 数据库结构与模拟数据
  - [x] SubTask 2.1: 建表 `hou_profiles`、`hou_car`、`hou_article`、`hou_chat_session`、`hou_chat_message`
  - [x] SubTask 2.2: 开启 RLS 并编写策略（车型/资讯匿名只读、写操作仅 admin、聊天表仅本人）
  - [x] SubTask 2.3: 创建统计函数 `hou_stat_overview()` 与索引（价格、类别、创建时间）
  - [x] SubTask 2.4: 为每张业务表插入 20 条有意义的模拟数据（车型、资讯、用户档案、会话）
  - [x] SubTask 2.5: 将全部 SQL 按执行顺序追加到 `hou_database.md`

- [x] Task 3: Edge Functions（AI 与算法）
  - [x] SubTask 3.1: 配置 Secret `SILICONFLOW_API_KEY`，封装硅基流动 `chat/completions` 调用
  - [x] SubTask 3.2: 实现 `hou-ai-chat`（会话落库、统一返回结构、CORS）
  - [x] SubTask 3.3: 实现 `hou-ai-voice-ask`（音频转写 `audio/transcriptions` + 车型检索 + 购车建议）
  - [x] SubTask 3.4: 实现 `hou-ai-car-comment`（管理员 token 校验 + 口碑生成 + 回填 `hou_ai_comment`）
  - [x] SubTask 3.5: 实现 `hou-car-recommend`（价格 0.5 / 类别 0.3 / 排量 0.2 加权，取前 4）

- [x] Task 4: 用户体系（登录 / 注册 / 个人中心）
  - [x] SubTask 4.1: `login.html` + `register.html`，含手机号/邮箱/密码正则校验与提交态处理
  - [x] SubTask 4.2: 接入 Supabase Auth，登录成功写 `localStorage.hou_token` 并跳转首页
  - [x] SubTask 4.3: `profile.html` 展示账号信息、浏览历史、搜索记录，并提供「后台管理」固定入口与退出登录

- [x] Task 5: 前台首页 `index.html`
  - [x] SubTask 5.1: header 导航、Swiper 轮播（自动播放 + 指示点）、Canvas 粒子背景
  - [x] SubTask 5.2: 车型分类 Tab 切换、热门车型卡片（hover 上浮过渡 + 标签呼吸动画）
  - [x] SubTask 5.3: 语音提问弹窗（MediaRecorder 录音、调用 `hou-ai-voice-ask`、结果展示）
  - [x] SubTask 5.4: 页面导航区，列出全部已完成 HTML 页面链接（detail 页除外）

- [x] Task 6: 车型列表与详情
  - [x] SubTask 6.1: `car-list.html` 条件筛选 + 关键词搜索 + 分页，搜索记录写入 localStorage
  - [x] SubTask 6.2: `car-detail.html` 用 `URLSearchParams` 解析 id 查询车型，展示参数与 `hou_ai_comment`
  - [x] SubTask 6.3: 详情页底部渲染 `hou-car-recommend` 返回的相似车型卡片

- [x] Task 7: 资讯列表与详情
  - [x] SubTask 7.1: `article-list.html` 分类筛选 + 分页
  - [x] SubTask 7.2: `article-detail.html` 渲染正文、阅读量自增、展示相关推荐

- [x] Task 8: 全站悬浮 AI 聊天窗
  - [x] SubTask 8.1: `js/hou_chat.js` + `css/hou_chat.css` 提供悬浮按钮与对话框，8 个前台页面统一引入
  - [x] SubTask 8.2: 调用 `hou-ai-chat` 渲染消息流，加载态与错误均输出到控制台

- [x] Task 9: 后台管理
  - [x] SubTask 9.1: `js/hou_admin.js` 统一鉴权（无 token 跳登录、非 admin 拒绝）
  - [x] SubTask 9.2: `admin-index.html` 仪表盘，ECharts 图表读取 `hou_stat_overview()` 真实数据
  - [x] SubTask 9.3: `admin-car.html` 列表/搜索/分页/CRUD + 【AI 生成车型口碑评价】按钮
  - [x] SubTask 9.4: `admin-article.html` 列表/搜索/分页/CRUD
  - [x] SubTask 9.5: `admin-user.html` 用户列表/搜索/分页/禁用启用

- [x] Task 10: 文档与交付物
  - [x] SubTask 10.1: 更新 `README.md`（项目名称、目录说明、Supabase 与 Edge Function 运行步骤）
  - [x] SubTask 10.2: 编写 `houyayue_interface.md`（4 个 Edge Function + 统计 RPC 的请求/响应示例）
  - [x] SubTask 10.3: 核对 `houyayue_prompt.md` 与 `hou_database.md` 记录完整、为追加式
  - [x] SubTask 10.4: 全站自查：本地资源、无 CDN、控制台无报错、鉴权拦截生效

# 任务依赖
- Task 2 依赖 Task 1（公共层与目录就绪）
- Task 3 依赖 Task 2（表结构与模拟数据就绪）
- Task 4 依赖 Task 2
- Task 5、Task 6、Task 7 依赖 Task 1、Task 2，可并行
- Task 8 依赖 Task 1、Task 3（聊天函数就绪）
- Task 9 依赖 Task 2、Task 3、Task 4（管理员账号与鉴权）
- Task 10 依赖其余全部任务
