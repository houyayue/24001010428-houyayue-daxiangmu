<!--
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
-->

# 汽车之家 PC 端模仿与制作

- 姓名：侯雅月
- 学号：24001010428
- 项目名称：汽车之家的模仿和制作
- 项目类别：模仿（PC 端汽车资讯网站）
- 技术栈：HTML5 + CSS3 + 原生 JavaScript ES6+ + Supabase（PostgreSQL / Auth / Edge Functions）
- 后端说明：课程指导书原方案为 Node.js Express + MySQL，本项目按实际部署条件统一改为 Supabase，前端仍为纯静态页面，不引入 Vue / React / jQuery / Bootstrap，不使用任何 CDN。

## 项目简介

本项目模仿汽车之家 PC 端，包含车型浏览、资讯阅读、用户登录注册、个人中心、后台管理，以及基于 Supabase Edge Function 的 AI 购车顾问能力：

1. 全站悬浮 AI 聊天窗（8 个前台页面共用）
2. 首页语音提问：MediaRecorder 录音 → 云端 ASR → 购车建议
3. 后台 AI 生成车型口碑评价并回填数据库，前台详情页展示
4. 自研加权相似度算法推荐相似车型（价格 0.5 / 类别 0.3 / 排量 0.2，取前 4）

## 目录说明

```
项目根目录/
├── frontend/                    前台与后台静态页面（所有修改均在此目录）
│   ├── index.html               前台首页（轮播、车型 Tab、Canvas 粒子、语音提问、页面导航）
│   ├── car-list.html            车型列表（筛选、搜索、分页）
│   ├── car-detail.html          车型详情（URLSearchParams 读取 id、AI 口碑、相似推荐）
│   ├── article-list.html        资讯列表
│   ├── article-detail.html      资讯详情（阅读量自增）
│   ├── login.html               登录
│   ├── register.html            注册
│   ├── profile.html             个人中心（含固定「后台管理」入口）
│   ├── admin-index.html         后台仪表盘（ECharts + 真实统计 RPC）
│   ├── admin-car.html           车型管理（CRUD + AI 生成口碑）
│   ├── admin-article.html       资讯管理（CRUD）
│   ├── admin-user.html          用户管理（CRUD、搜索、分页、禁用/启用）
│   ├── car-3d.html              3D 展车台（Three.js 参数化建模）
│   ├── css/                     houyayue.css 全站公共样式、页面样式、Swiper / animate.css 本地文件
│   ├── js/                      supabase.js、hou_common.js、页面脚本、ECharts / Swiper / Three.js 本地文件
│   ├── images/                  本地 SVG 图片素材（车型、资讯、轮播、头像）
│   └── fonts/                   本地 iconfont 字体
├── supabase/functions/          Edge Functions 源码
│   ├── hou-ai-chat/             AI 聊天代理
│   ├── hou-ai-voice-ask/        语音识别 + 购车建议
│   ├── hou-ai-car-comment/      管理员生成车型口碑
│   └── hou-car-recommend/       自研加权相似度推荐
├── docs/                        课程资料（英文命名，避免中文文件名）
│   ├── course_guide.docx        实验指导书
│   ├── report_template.doc      项目报告模板
│   ├── project_brief.txt        项目说明
│   └── dev_info.txt             仓库地址、管理端地址、账号信息
├── .trae/specs/                 规划文档（spec / tasks / checklist）
├── AGENTS.md                    项目规范
├── README.md                    项目说明
├── hou_database.md              数据库 SQL 执行记录（追加式）
├── houyayue_prompt.md           AI 提示词记录（追加式）
└── houyayue_interface.md        接口文档
```

## 运行步骤

### 1. 本地预览

在项目根目录执行：

```bash
cd frontend
python -m http.server 8000
```

浏览器打开 `http://localhost:8000/index.html`。
语音提问功能需要浏览器麦克风权限，必须使用 `localhost` 或 `https` 环境，不能直接双击 `file://` 打开。

也可使用 VS Code 的 Live Server 打开 `frontend/index.html`。

### 2. Supabase 配置

项目已连接 Supabase 项目 `ndplimhfdiqahtpjawwj`，`frontend/js/hou_common.js` 中已写入项目 URL 与 anon key，无需额外配置即可读取车型与资讯数据。

数据库表、RLS、统计函数与模拟数据见 `hou_database.md`，每张业务表预置 20 条模拟数据。

### 3. 管理员账号

- 管理端首页：`http://localhost:8000/admin-index.html`
- 管理员账号：`admin@hou.com`
- 管理员密码：`HouAdmin123`

未登录或非管理员访问后台页面会自动跳转 `login.html`。

### 4. 部署 Edge Functions 与配置大模型密钥

Edge Function 源码位于 `supabase/functions/`，已部署到 Supabase。首次在其他环境部署时：

```bash
npx supabase functions deploy hou-ai-chat --project-ref <project-ref>
npx supabase functions deploy hou-ai-voice-ask --project-ref <project-ref>
npx supabase functions deploy hou-ai-car-comment --project-ref <project-ref>
npx supabase functions deploy hou-car-recommend --project-ref <project-ref>
```

大模型密钥只存放于 Supabase Edge Function Secrets，前端不出现密钥：

```bash
npx supabase secrets set SILICONFLOW_API_KEY=你的硅基流动密钥 --project-ref <project-ref>
```

未配置密钥时，AI 聊天、语音提问、AI 口碑接口会返回「服务端未配置 SILICONFLOW_API_KEY」提示，其余页面功能不受影响。

## 图片来源与版权说明

- 车型实拍图（`frontend/images/hou_car_01.jpg ~ hou_car_20.jpg`）来自 **Wikimedia Commons** 自由许可图库（CC0 / CC BY / CC BY-SA），涵盖比亚迪汉EV、宋PLUS（海外版 Seal U）、特斯拉 Model Y、大众途观、丰田凯美瑞、本田 CR-V、吉利星越 L（Monjaro）、长安 CS75 PLUS、理想 L7、蔚来 ES6（海外版 EL6）、小鹏 G6、问界 M7、宝马 3 系、奔驰 C 级、奥迪 A4、别克、丰田赛那、五菱、日产、奇瑞瑞虎 8 等品牌与车型；各图作者与许可见 Wikimedia Commons 对应文件页。
- 首页轮播横幅复用上述车型实拍图（汉EV / 小鹏G6 / CR-V）；3D 展车台（car-3d.html）贴图来源已在页面内标注。
- 以上图片仅用于课程教学演示，不用于商业用途；车型外观与商标归各汽车厂商所有。项目遵守课程要求，全部图片下载到本地 `images/` 目录，页面无任何 CDN 引用，未使用汽车之家等带防盗链、有版权保护的原图。

## 自查对照

- 所有静态资源（Swiper、ECharts、animate.css、iconfont、图片）均为本地文件，无 CDN 引用
- 详情页通过 `URLSearchParams` 解析 id，无写死数据
- 仪表盘图表数据来自 `hou_stat_overview()` 实时统计
- 清除 `localStorage.hou_token` 后访问后台自动跳转登录页
- 密码由 Supabase Auth 加密存储
- 两项 LLM 功能具备真实业务能力：语音提问、后台生成车型口碑
- 相似车型推荐为手写加权算法，未调用大模型
- 所有 CSS 类名、JS 变量/函数名、数据库表与字段均以 `hou_` 开头
- 每个文件头部含姓名、学号、时间、大模型注释
