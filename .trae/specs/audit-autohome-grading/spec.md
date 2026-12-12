# 汽车之家复刻项目 · 评分标准审计与整改 Spec

## Why

对照《高级网页设计I 三级项目实验指导书》第八章 20 项评分标准（每项 5 分）逐条自查后，项目主体功能（9 个前台页面、4 个后台页面、Supabase 数据层、4 个 Edge Function、真实 LLM 调用、仪表盘真实数据）已达标；但仍存在若干会直接扣分的缺口：Git 仅 1 次提交且无远程仓库（评分项 17 可能全扣 5 分）、后台用户实体缺增/改/删（评分项 12）、数据库导出 SQL 与提交物命名缺失（评分项 15）、`项目说明.txt` 仍写 Node.js + MySQL + `lisi_` 前缀与实现完全不符（评分项 15）、根目录中文文件名与 `node_modules` 等无关文件（评分项 1、2），以及演示视频、项目报告、参考截图三项交付物未产出（评分项 4、16）。

本次整改只补齐上述缺口，不重做已验收功能，不改动汽车之家页面原有布局与 3D 展车台实现。

## What Changes

- **Git 版本管理**：将现有单一提交按功能拆分为多次语义化提交（feat / fix / docs / chore），配置远程仓库并推送为公开仓库，README 写入仓库地址。
- **后台用户管理补 CRUD**：`admin-user.html` + `js/hou_admin_user.js` 增加新增、编辑、删除（含表单校验、编辑弹窗、删除二次确认），使 3 个后台实体均满足「增删改查 + 搜索 + 分页」。
- **接口文档补全**：`houyayue_interface.md` 增加列表 / 详情 / 搜索三类数据接口的 GET 请求路径、参数表与响应示例，并说明 PostgREST 响应与统一结构 `{code,message,data}` 的映射关系。
- **数据库导出文件**：新增 `24001010428-侯雅月.sql`（建表 + RLS + 统计函数 + 每表 20 条测试数据），并在 `hou_database.md` 末尾追加导出说明（只追加，不覆盖）。
- **提交物命名与打包**：按附录 B 产出 `24001010428-侯雅月-prompt.md`、`24001010428-侯雅月-interface.md`、`24001010428-侯雅月-database.md`（内容与现有记录文件一致），并提供打包清单说明排除项。
- **文档一致性**：`项目说明.txt` 改为 Supabase（路径 B）实际方案（表名 `hou_*`、Edge Functions、目录结构、3D 展车台、真实接口清单）；README 补充 3D 展车台、`AGENTS.md` 即 agents.md 说明、`models/` 备用模型说明、发布链接与评分对照。
- **统一 CSS 命名**：将全站统一样式 `css/hou_common.css` 重命名为 `css/houyayue.css`（本人姓名全拼），同步更新全部页面引用与文档。
- **证据归档**：采集原站参考截图与各页面/功能运行截图，存入 `docs/screenshots/`（英文命名）。
- **项目报告与视频准备**：按《三级项目报告》模板生成报告初稿（含 20 项评分对照、JS 效果与动画用途说明、创新点、AI 使用说明、截图位）；输出演示视频分镜脚本供本人录制（MP4 录制由本人完成）。

## Impact

- 受影响能力：后台用户管理、接口文档、数据库交付物、项目文档、样式文件引用、版本管理、课程交付物。
- 受影响代码与文件：
  - `frontend/admin-user.html`、`frontend/js/hou_admin_user.js`、`frontend/css/hou_admin_user.css`
  - 全部前台/后台 HTML 的 CSS 引用（`css/hou_common.css` → `css/houyayue.css`）
  - 根目录 `README.md`、`项目说明.txt`、`houyayue_interface.md`、`hou_database.md`、新增 `24001010428-侯雅月.sql` 与三份重命名记录文件
  - 新增 `docs/`（截图与报告初稿）
- 不改动：`frontend/js/hou_car3d.js`、`frontend/car-3d.html` 的建模与交互逻辑、前台页面布局与配色、Supabase 现有表结构与 Edge Functions 业务逻辑（仅在后台用户管理需要时追加 RLS 策略）。

## ADDED Requirements

### Requirement: 后台用户实体完整 CRUD

系统 SHALL 在后台用户管理页提供新增、编辑、删除三项操作，与管理车型、管理资讯保持同等能力。

#### Scenario: 新增后台用户

- **WHEN** 管理员在 `admin-user.html` 点击「新增用户」并填写昵称、邮箱、角色、状态后提交
- **THEN** 前端向 `hou_profiles` 插入一条记录，列表刷新并出现该用户，控制台输出请求与响应数据

#### Scenario: 编辑与删除

- **WHEN** 管理员点击某行「编辑」修改昵称或角色并保存，或点击「删除」并在二次确认中确认
- **THEN** 对应记录在数据库中更新/删除，列表与分页总数同步刷新；失败时页面提示错误且控制台输出 `console.error`

#### Scenario: 未登录访问

- **WHEN** 清除 localStorage 中的 `hou_token` 后直接访问 `admin-user.html` 或执行写操作
- **THEN** 页面跳转 `login.html`，写操作被 RLS 拒绝

### Requirement: 接口文档覆盖列表、详情、搜索

接口文档 SHALL 为车型与资讯的列表、详情、搜索三类接口给出请求方法、完整路径、参数表与响应示例，并说明统一响应结构。

#### Scenario: 按文档调用列表接口

- **WHEN** 按文档构造 `GET /rest/v1/hou_car?select=*&offset=0&limit=10` 并携带 anon key
- **THEN** 返回 JSON 数组，字段与文档示例一致

#### Scenario: 接口数量达标

- **WHEN** 统计文档中带请求与响应示例的接口
- **THEN** 不少于 5 个，且包含列表、详情、搜索

### Requirement: 数据库可按文档重建

系统 SHALL 提供完整数据库导出 SQL 文件，包含建表、RLS 策略、统计函数与每表 20 条测试数据。

#### Scenario: 全新环境重建

- **WHEN** 在空数据库按顺序执行 `24001010428-侯雅月.sql`
- **THEN** 得到与线上一致的 5 张表、策略、函数与测试数据，仪表盘可正常出图

### Requirement: 提交物命名符合附录 B

交付物 SHALL 按 `学号-姓名-*.md`、`学号-姓名.sql` 命名，且源码包不包含 `node_modules` 等无关文件。

#### Scenario: 检查根目录交付物

- **WHEN** 查看待提交目录
- **THEN** 存在 `24001010428-侯雅月-prompt.md`、`24001010428-侯雅月-interface.md`、`24001010428-侯雅月-database.md`、`24001010428-侯雅月.sql`，且有打包说明列出排除项（`node_modules/`、`.trae/`、`.agents/`、`.trae-html-share-packages/`、`*.code-workspace`、中文命名的课程原始文件）

### Requirement: 版本管理体现真实开发过程

项目 SHALL 在 Git 中保留不少于 3 次粒度与功能对应的提交，并托管到公开仓库。

#### Scenario: 查看提交历史

- **WHEN** 执行 `git log --oneline`
- **THEN** 显示不少于 5 条 `feat/fix/docs/chore` 前缀的提交，且 `git remote -v` 指向公开仓库地址，README 中写入该地址

## MODIFIED Requirements

### Requirement: 项目说明文档与实现一致

`项目说明.txt` 与 `README.md` 描述的技术方案 SHALL 与实际代码一致：后端为 Supabase（路径 B），表名与字段前缀为 `hou_`，接口为 PostgREST + Edge Functions，目录为 `frontend/` 与 `supabase/functions/`，前台页面含 `car-3d.html` 共 9 页。

#### Scenario: 对照文档与代码

- **WHEN** 评审按 `项目说明.txt` 检查项目
- **THEN** 文档中出现的表名、接口、目录均可在代码中找到，不再出现 `lisi_` 前缀、Node.js Express、MySQL、`backend/` 等与实现不符的描述

### Requirement: 全站统一样式文件命名

全站公共样式文件 SHALL 使用本人姓名全拼命名（`houyayue.css`），所有页面引用同一文件。

#### Scenario: 检查页面引用

- **WHEN** 打开任一前台或后台页面查看 `<link>` 标签
- **THEN** 引用 `css/houyayue.css`，且该文件包含全站基础布局、页头页脚、按钮、表单等公共样式

## REMOVED Requirements

### Requirement: 无

**Reason**: 本次为缺口补齐，不删除既有功能。
**Migration**: 不适用。
