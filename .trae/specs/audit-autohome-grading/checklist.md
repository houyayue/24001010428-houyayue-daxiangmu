# 验收清单（对照 20 项评分标准 + 附录 B 提交物）

> 说明：已在 2026-12-13 完成一次全项目实测审计，下列已勾选项为当前代码/文档即可确认达标；未勾选项对应 `tasks.md` 中的整改任务，完成后逐项复核勾选。
> LLM 实测结论：`POST /functions/v1/hou-ai-chat` 返回 `code:0` 与真实模型回复（`deepseek-ai/DeepSeek-V4-Flash`），服务端密钥已配置。

## 一、20 项评分标准

* [x] 1\. 网站总体设计：9 个前台页 + 4 个后台页，均含 header/main/footer 与 viewport，结构完整
* [ ] 1-1. 无无关文件：删除 `frontend/build/`，验证提交目录不含 `node_modules/` 与中文命名课程文件（Task 5.4、7.3）
* [x] 2\. 目录结构：前后端分离（`frontend/` 与 `supabase/functions/`），资源按 css/js/images/fonts 分类，README 含概况/架构/运行步骤
* [x] 2-1. 命名规范：目录与文件均为英文（`frontend/`、`supabase/`、`hou_*`）
* [x] 3\. 项目规范与命名：`hou_` 前缀统一，根目录存在 `AGENTS.md` 且含命名/目录/代码风格约定，42 个自建源码文件头部均含姓名、学号、时间、大模型
* [x] 4\. 页面相似度（代码侧）：首页、车型列表、车型详情按汽车之家 PC 版布局复刻，配色与组件顺序一致
* [ ] 4-1. 页面相似度（证据侧）：保存原站参考截图并写入报告，说明走「还原」路径（Task 8.2、9.1）
* [x] 5\. 风格与美观度：全站统一 1200px 定宽容器、统一色板与字号层级，自定义 CSS 约 4000 行，未套用任何框架
* [x] 6\. 静态资源与图标：Swiper / ECharts / animate.css / iconfont / 图片全部本地，全站无 CDN；iconfont 在首页等页面使用 50+ 处（远超 3 处）
* [x] 7. 列表与详情：列表页 Flex/Grid 布局 + 分页；详情页 `URLSearchParams` 解析 id，内容项多于列表
* [x] 8\. JavaScript 效果：轮播、Tab 切换、滚动监听/返回顶部、localStorage、表单校验、搜索过滤、分页、录音、3D 拖拽缩放，共 9 项（≥6，覆盖 3 类以上）
* [x] 9\. 动画：hover transition（0.3s ease）、标签呼吸 animation、Canvas 粒子（requestAnimationFrame），覆盖 3 种
* [ ] 9-1. 动画与效果说明：报告需标注每项用途、触发方式、时长与缓动（Task 9.1）
* [x] 10\. 数据与接口：主数据由 Supabase PostgREST 的 JSON 接口驱动；已有 4 个 Edge Function + 1 个统计 RPC + 数据表查询接口
* [ ] 10-1. 接口文档覆盖列表/详情/搜索且接口数 ≥5、响应结构统一（Task 3）
* [x] 11\. 登录与注册：`login.html`/`register.html` 含正则校验，Supabase Auth 加密存储密码，刷新后登录态由 session 恢复
* [ ] 12\. 后台管理：车型、资讯两实体 CRUD + 搜索 + 分页已达标；用户实体缺新增/编辑/删除（Task 1）
* [x] 12-1. 后台鉴权：无 token 访问后台页跳转 `login.html`，写操作受 RLS 限制
* [x] 13. 图表设计：仪表盘 3 个 ECharts 图表数据来自 `hou_stat_overview()` 实时统计，非写死
* [x] 14\. LLM 调用：AI 聊天、语音提问、AI 口碑 3 项，密钥仅在 Edge Function Secrets；实测聊天接口返回真实模型回复
* [ ] 14-1. LLM 说明材料：报告需写调用目的、方式、效果与请求截图（Task 9.1）
* [ ] 15\. 开发过程记录：提示词记录 40+ 条、接口文档、数据库文档均在；缺数据库导出 SQL、提交物命名与项目说明不一致（Task 3、4、5、6）
* [ ] 16\. 演示视频与项目报告：尚未产出（Task 9，视频由本人录制）
* [ ] 17\. 项目发布：当前仅 1 次提交且无远程仓库（Task 7）
* [x] 18\. 扩展技术：Three.js 参数化放样 3D 展车台（约 900 行，含 Catmull-Rom 轮廓插值、曲面分格车窗、自动旋转/拖拽/缩放）、Supabase Edge Functions + RLS、自研加权推荐算法
* [x] 19\. 创新性与实用性：3D 展车台、AI 购车顾问、语音提问、AI 口碑生成、相似车型推荐均属自有扩展
* [ ] 19-1. 报告需明确写出创新点与实用价值说明（Task 9.1）
* [ ] 20\. 项目问答准备：需准备基础题（viewport、URL 传参、localStorage、RLS、CORS）与实现题答辩要点（Task 9.1 报告附录）

## 二、附录 B 提交物

* [ ] 1. 源码包 `24001010428-侯雅月.zip`（排除 node\_modules、.trae、.agents 等）
* [x] 2. `README.md` + `AGENTS.md` 位于根目录
* [ ] 3. `24001010428-侯雅月-prompt.md`（≥10 条，含时间/提示词/模型）
* [ ] 4. `24001010428-侯雅月-interface.md`（每接口含路径、方法、参数、响应示例）
* [ ] 5. `24001010428-侯雅月-database.md`（建表 SQL 按执行顺序 + 每表测试数据）
* [ ] 6. `24001010428-侯雅月.sql`（数据库导出）
* [ ] 7. `24001010428-侯雅月.mp4`（1–3 分钟，本人出镜或语音）
* [ ] 8. `24001010428-侯雅月.pdf` 与 `.docx`（项目报告）
* [ ] 9\. 发布链接（GitHub/Gitee 公开仓库）写入报告与 README

## 三、工程约束

* [x] 所有 CSS 类名、JS 变量/函数名、表名字段名均以 `hou_` 开头
* [x] 每个文件头部含「姓名：侯雅月 | 学号：24001010428 / 时间 / 大模型」
* [x] 服务器返回数据与错误均输出到浏览器控制台
* [x] `houyayue_prompt.md`、`hou_database.md` 为追加写入，未覆盖历史内容
* [x] 新增页面均在 `frontend/index.html` 保留超链接入口（`car-3d.html` 已加 3 处入口）
* [ ] 全站统一样式文件命名为 `houyayue.css` 且所有页面引用一致（Task 2）

## 四、2026-12-13 第二次复查（针对上一轮整改后的现状）

已实测通过：

- [x] 后台用户管理代码层已具备新增 / 编辑 / 删除（admin-user.html + hou_admin_user.js，node --check 通过）
- [x] 全站公共样式已统一为 css/houyayue.css，13 个页面引用一致，旧 hou_common.css 已删除
- [x] 接口文档扩展到 12 节，含列表 / 搜索 / 详情 / 资讯 / 后台 CRUD 的请求路径、参数表与响应示例
- [x] frontend/node_modules（96MB）与 frontend/build 已清理，frontend 体积 14.7MB
- [x] LLM 实测可用：hou-ai-chat 返回 code:0 与真实模型回复
- [x] Git 已有 13 次提交并推送到公开仓库（远端与本地一致）
- [x] 每张业务表 20 条模拟数据、仪表盘走 hou_stat_overview 真实统计

仍未通过（按扣分影响排序）：

- [ ] A. hou_profiles 管理员新增策略未执行：实测 POST /rest/v1/hou_profiles 返回 403，后台「新增用户」暂不可用（评分项 12，约 0.5 分）
- [ ] B. docs 中的「项目说明.txt」仍写 Node.js Express + MySQL + lisi_ 前缀表 + 8 个页面，与 Supabase + hou_ 前缀 + 9 个页面不符（评分项 15，每处 1 分）
- [ ] C. 缺数据库导出 SQL（附录 B 第 6 项）
- [ ] D. 缺 学号-姓名-prompt.md / -interface.md / -database.md 三份提交物（附录 B 第 3–5 项）
- [ ] E. 缺演示视频 MP4 与项目报告 PDF/DOCX（评分项 16，10 分）
- [ ] F. 缺原站参考截图与页面运行截图，.screenshots 为空（评分项 4）
- [ ] G. 根目录保留中文文件名（用户明确要求放回），存在评分项 2 的 1 分风险
- [ ] H. 根目录为 AGENTS.md（大写），评分标准写的是 agents.md，建议 README 注明以避免被判缺失