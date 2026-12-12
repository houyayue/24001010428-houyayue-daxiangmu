# 任务清单

> 约束：所有改动遵守 AGENTS.md —— 类名/变量/函数/表名 `hou_` 前缀、文件头注释（姓名/学号/时间/大模型）、`houyayue_prompt.md` 与 `hou_database.md` 只追加不覆盖、代码文件均在 `frontend/` 内。
> 说明：Task 9 的视频录制由本人完成，其余可自动执行。

- [ ] Task 1: 补齐后台用户管理的新增、编辑、删除（评分项 12）
  - [ ] SubTask 1.1: `frontend/admin-user.html` 增加「新增用户」按钮、编辑/删除行按钮与表单弹窗（昵称、邮箱、角色、状态），沿用 `hou_` 类名与后台既有弹窗样式
  - [ ] SubTask 1.2: `frontend/js/hou_admin_user.js` 实现 `hou_user_open_form` / `hou_user_save`（insert 或 update）/ `hou_user_delete`，含必填与邮箱正则校验、删除二次确认、成功后刷新列表与分页
  - [ ] SubTask 1.3: 确认 `hou_profiles` 的管理员写策略已覆盖 insert / update / delete，不足则在 `hou_database.md` 追加策略 SQL（只追加）并在 Supabase 执行
  - [ ] SubTask 1.4: 浏览器实测：新增→列表出现→编辑→删除，控制台无 error；清除 token 后访问被拦截

- [ ] Task 2: 统一全站样式文件命名为本人姓名全拼（指导书阶段 3 要求）
  - [ ] SubTask 2.1: 将 `frontend/css/hou_common.css` 复制为 `frontend/css/houyayue.css`（保留文件头注释），删除原文件
  - [ ] SubTask 2.2: 批量替换全部前台/后台 HTML 中 `css/hou_common.css` 的引用为 `css/houyayue.css`（带版本参数）
  - [ ] SubTask 2.3: 更新 `README.md` 目录说明中的样式文件描述
  - [ ] SubTask 2.4: 浏览器抽查首页、车型列表、后台仪表盘样式无回归

- [ ] Task 3: 补全接口文档的列表、详情、搜索接口（评分项 10、15）
  - [ ] SubTask 3.1: 在 `houyayue_interface.md` 增加「7. 数据查询接口（PostgREST）」章节：车型列表（分页）、车型详情（按 id）、车型搜索（关键词）、资讯列表、资讯详情，各含方法、路径、参数表、响应示例
  - [ ] SubTask 3.2: 补充「响应结构统一说明」：PostgREST 的 `data/error/status` 与 `{code,message,data}` 的对应关系，以及 `hou_select` / `hou_write` 封装的错误处理约定
  - [ ] SubTask 3.3: 在文档开头增加接口总数统计表（≥5 个含请求与响应示例），与实际调用一一对应

- [ ] Task 4: 产出数据库导出 SQL 与测试数据（评分项 15、附录 B 第 6 项）
  - [ ] SubTask 4.1: 汇总 `hou_database.md` 中全部建表、索引、RLS 策略、统计函数与 INSERT 语句，生成 `24001010428-侯雅月.sql`（按执行顺序、可直接重建）
  - [ ] SubTask 4.2: 校验 SQL 中每张业务表均有 20 条测试数据，且包含管理员账号说明
  - [ ] SubTask 4.3: 在 `hou_database.md` 末尾追加一段导出文件说明（只追加，不修改既有内容）

- [ ] Task 5: 提交物命名与打包整理（附录 B、评分项 1、2）
  - [ ] SubTask 5.1: 生成 `24001010428-侯雅月-prompt.md`、`24001010428-侯雅月-interface.md`、`24001010428-侯雅月-database.md` 三份副本（内容分别等同现有 `houyayue_prompt.md`、`houyayue_interface.md`、`hou_database.md`）
  - [ ] SubTask 5.2: 生成 `24001010428-侯雅月.sql`（引用 Task 4 产物）
  - [ ] SubTask 5.3: 在 `README.md` 增加「提交物与打包说明」：列出提交物清单与排除项（`node_modules/`、`.trae/`、`.agents/`、`.trae-html-share-packages/`、`skills-lock.json`、`*.code-workspace`、中文命名的课程原始文件），并说明 `AGENTS.md` 即要求中的 agents.md
  - [ ] SubTask 5.4: 删除 `frontend/build/` 空目录；在 README 说明 `frontend/models/tesla_model3.glb` 为备用外部模型样例（页面当前使用程序化建模）

- [ ] Task 6: 修正文档与实现不一致（评分项 15）
  - [ ] SubTask 6.1: 重写 `项目说明.txt`：后端路径改为 B（Supabase）、表名 `hou_car/hou_article/hou_profiles/hou_chat_session/hou_chat_message`、目录 `frontend/` + `supabase/functions/`、页面清单补 `car-3d.html`（共 9 个前台页）、接口改为 PostgREST + 4 个 Edge Function + 统计 RPC、LLM 密钥存放于 Supabase Secrets
  - [ ] SubTask 6.2: `README.md` 补充 3D 展车台页面、发布仓库链接占位、评分项自查对照（20 项）

- [ ] Task 7: 版本管理与公开仓库（评分项 17）
  - [ ] SubTask 7.1: 追加一条 prompt 记录后，按功能拆分提交（如 `feat: 补齐后台用户 CRUD`、`docs: 补全接口文档与数据库导出`、`chore: 整理提交物命名` 等，≥5 次）
  - [ ] SubTask 7.2: 配置远程仓库 `https://github.com/houyayue/24001010428-houyayue-daxiangmu.git` 并推送；若缺少授权则输出需用户执行的命令
  - [ ] SubTask 7.3: 确认 `.gitignore` 已排除 `node_modules/`、`.env`，且 `git status` 中无无关文件待提交

- [ ] Task 8: 采集参考截图与运行截图（评分项 4、16）
  - [ ] SubTask 8.1: 在 `docs/screenshots/` 下保存首页、车型列表、车型详情、资讯列表、资讯详情、登录、注册、个人中心、3D 展车台、后台四个页面的运行截图（英文命名，如 `hou_home.png`）
  - [ ] SubTask 8.2: 采集汽车之家原站参考截图（首页/车型列表/车型详情），若站点反爬无法访问，则记录说明并标注由本人补充

- [ ] Task 9: 项目报告初稿与演示视频脚本（评分项 16，视频由本人录制）
  - [ ] SubTask 9.1: 按 `高级网页设计I 三级项目报告2026.doc` 模板生成报告初稿（`docs/24001010428-侯雅月-项目报告.docx`）：项目概况、技术架构、页面清单、接口与数据库说明、20 项评分对照、6 项 JS 效果与 3 处动画的用途/触发/时长/缓动、LLM 使用过程、创新点与实用价值、Git 链接与截图占位
  - [ ] SubTask 9.2: 输出 1–3 分钟演示视频分镜脚本（写入报告附录）：项目介绍 → 前台浏览 → 登录注册 → 后台 CRUD 与仪表盘 → AI 聊天/语音提问/AI 口碑 → 3D 展车台 → 技术亮点

# 任务依赖

- Task 4 与 Task 5.2 存在产物依赖：先完成 Task 4，再复制/引用于 Task 5
- Task 5.1 依赖 Task 3（接口文档定稿后再复制命名副本）
- Task 7 依赖 Task 1、2、3、4、5、6（提交内容稳定后再拆分提交与推送）
- Task 8 依赖 Task 2（样式文件改名后截图，避免截图与代码不符）
- Task 9 依赖 Task 8（报告需插入截图）
- 可并行：Task 1、Task 3、Task 6 互不依赖
