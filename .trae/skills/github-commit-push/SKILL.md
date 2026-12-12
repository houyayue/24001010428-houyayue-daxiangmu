---
name: github-commit-push
description: Commit the whole project and push it to the configured GitHub remote over SSH. Use when the user asks to 提交到 GitHub、commit 并 push、推送到远程仓库 or 发布项目. Do not use for pull, rebase, merge conflict resolution, or force push.
---

# GitHub 提交与推送

把当前仓库的全部改动提交并推送到 `git@github.com:houyayue/24001010428-houyayue-daxiangmu.git`（SSH 公钥已配置，无需再输入账号密码）。

## 前置检查

1. 在项目根目录执行（本仓库根目录即 `24001010428-侯雅月/`）。
2. 确认分支：本仓库主分支为 `master`，推送时使用 `-u origin master`。
3. 确认 `.gitignore` 至少包含 `node_modules/`、`.env`、`.trae-html-share-packages/`。最后一项是 160MB+ 的页面分享包，提交会撑爆仓库并导致推送失败。

## 提交信息规范

使用 Conventional Commits 前缀，主题用中文简述：

- `feat:` 新页面 / 新功能
- `fix:` 修复缺陷
- `docs:` README、接口文档、数据库文档、提示词记录
- `chore:` 依赖、资源、配置、目录整理

单个提交改动过多时按路径分组多次提交，避免一次性 push（课程评分要求提交粒度与功能对应、次数不少于 3 次）。推荐分组顺序：

1. `chore:` 本地第三方库与字体资源（`frontend/js/*.min.js`、`frontend/css/*.min.css`、`frontend/fonts/`、`frontend/images/`）
2. `feat:` 前台页面与公共脚本（`frontend/*.html`、`frontend/js/hou_*.js`、`frontend/css/hou_*.css`）
3. `feat:` 后台管理与 3D 展车台
4. `feat:` Supabase 数据层与 Edge Functions（`supabase/`）
5. `docs:` 文档与记录（`README.md`、`AGENTS.md`、`hou_database.md`、`houyayue_*.md`）
6. `chore:` 工程配置（`.gitignore`、`.trae/`）

## 执行

单次提交并推送：

```powershell
powershell -ExecutionPolicy Bypass -File .trae\skills\github-commit-push\scripts\hou_git_push.ps1 -Message "feat: 新增 3D 展车台"
```

已完成分组提交、只推送：

```powershell
powershell -ExecutionPolicy Bypass -File .trae\skills\github-commit-push\scripts\hou_git_push.ps1 -SkipCommit
```

脚本会依次完成：校验仓库 → 配置/校正 `origin` → 校正 `.gitignore` → `git add -A` 并提交 → 探测远程连通性 → `git push -u origin master`。

本机 22 端口被网络阻断，`ssh -p 22 git@github.com` 会连接被拒。脚本已内置回退：探测失败时自动改用 `ssh -p 443 -o HostName=ssh.github.com`，不需要改 `~/.ssh/config`，也不需要改远程地址。

## 维护注意

- 修改 `scripts/hou_git_push.ps1` 后必须保存为 **UTF-8 with BOM**。PowerShell 5 会把无 BOM 的 UTF-8 当 ANSI 读取，脚本里的中文会被解析成乱码并直接报语法错误。
- 提交信息统一由脚本写入临时 UTF-8 文件后经 `git commit -F` 传入，避免 PowerShell 5 向 git 传中文参数时乱码；手工提交时同样建议用 `-F`。


## 成功判据

- `git status` 显示 `nothing to commit, working tree clean`
- `git log --oneline` 包含本次提交
- `git ls-remote --heads origin` 返回与本地 `master` 相同的提交哈希
- 推送输出中出现 `master -> master` 或 `new branch`

## 禁止项

- 不使用 `--force`、`--force-with-lease`，不改写已推送的历史（`rebase`、`commit --amend`）
- 不提交 `node_modules/`、`.env`、`.trae-html-share-packages/`
- 不在未确认的情况下把大模型密钥写入任何被跟踪文件；密钥只存于 Supabase Edge Function Secrets
- 推送失败先看 SSH 连通性（`ssh -T git@github.com`），不要反复重试同一命令

## 记录

按项目规范，每次收到开发指令后先在 `houyayue_prompt.md` 追加一条记录（时间 | 提示词全文 | 大模型名称），再提交，保证提交内容与记录一致。追加时不覆盖历史内容。
