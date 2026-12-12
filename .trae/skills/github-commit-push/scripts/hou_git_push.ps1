<#
姓名：侯雅月 | 学号：24001010428
时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
文件说明：提交并推送当前项目到 GitHub（SSH）。校验仓库、校正 origin 与 .gitignore、提交改动、推送分支。
用法：
  powershell -ExecutionPolicy Bypass -File .trae\skills\github-commit-push\scripts\hou_git_push.ps1 -Message "feat: 新增功能"
  powershell -ExecutionPolicy Bypass -File .trae\skills\github-commit-push\scripts\hou_git_push.ps1 -SkipCommit
#>
param(
  [string]$Message = "",
  [string]$RemoteUrl = "git@github.com:houyayue/24001010428-houyayue-daxiangmu.git",
  [string]$Branch = "master",
  [switch]$SkipCommit,
  [switch]$SkipPush
)

$ErrorActionPreference = "Stop"

function Hou-Step([string]$Text) {
  Write-Host "==> $Text" -ForegroundColor Cyan
}

Hou-Step "校验 Git 仓库"
$repoRoot = git rev-parse --show-toplevel 2>$null
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($repoRoot)) {
  throw "当前目录不是 Git 仓库，请在项目根目录执行本脚本"
}
Set-Location $repoRoot
Write-Host "仓库根目录：$repoRoot"

Hou-Step "校正远程地址 origin"
$remoteNames = @(git remote)
if ($remoteNames -notcontains "origin") {
  git remote add origin $RemoteUrl
  if ($LASTEXITCODE -ne 0) { throw "添加远程仓库失败" }
  Write-Host "已添加 origin：$RemoteUrl"
} else {
  $currentUrl = (git remote get-url origin).Trim()
  if ($currentUrl -ne $RemoteUrl) {
    git remote set-url origin $RemoteUrl
    if ($LASTEXITCODE -ne 0) { throw "更新远程地址失败" }
    Write-Host "已更新 origin：$currentUrl -> $RemoteUrl"
  } else {
    Write-Host "origin 已是目标地址"
  }
}

Hou-Step "校正 .gitignore"
$ignorePath = Join-Path $repoRoot ".gitignore"
$ignoreLines = @()
if (Test-Path $ignorePath) {
  $ignoreLines = @(Get-Content -Path $ignorePath)
}
$requiredIgnores = @("node_modules/", ".env", ".trae-html-share-packages/")
$missingIgnores = @()
foreach ($item in $requiredIgnores) {
  if ($ignoreLines -notcontains $item) {
    $missingIgnores += $item
  }
}
if ($missingIgnores.Count -gt 0) {
  Add-Content -Path $ignorePath -Value ("`n" + ($missingIgnores -join "`n")) -Encoding UTF8
  Write-Host ("已补充忽略规则：" + ($missingIgnores -join "、"))
} else {
  Write-Host "忽略规则已齐备"
}

if (-not $SkipCommit) {
  Hou-Step "暂存并提交改动"
  if ([string]::IsNullOrWhiteSpace($Message)) {
    $Message = "chore: 同步项目文件 " + (Get-Date -Format "yyyy-MM-dd HH:mm")
  }
  git add -A
  if ($LASTEXITCODE -ne 0) { throw "git add 失败" }
  $staged = @(git diff --cached --name-only)
  if ($staged.Count -eq 0) {
    Write-Host "没有需要提交的改动，跳过 commit"
  } else {
    # 通过 UTF-8 文件传入提交信息，避免 PowerShell 5 向 git 传中文参数时乱码
    $messageFile = Join-Path $env:TEMP ("hou_commit_msg_" + [guid]::NewGuid().ToString("N") + ".txt")
    [System.IO.File]::WriteAllText($messageFile, $Message, (New-Object System.Text.UTF8Encoding($false)))
    git commit -F $messageFile
    $commitCode = $LASTEXITCODE
    Remove-Item -LiteralPath $messageFile
    if ($commitCode -ne 0) { throw "git commit 失败" }
    Write-Host ("已提交 " + $staged.Count + " 个文件：" + $Message)
  }
} else {
  Write-Host "已跳过 commit（-SkipCommit）"
}

if (-not $SkipPush) {
  Hou-Step "检查远程连通性"
  $remoteHeads = @(git ls-remote --heads origin 2>&1)
  if ($LASTEXITCODE -ne 0) {
    throw "无法访问远程仓库，请先执行 ssh -T git@github.com 确认公钥已生效"
  }
  Hou-Step "推送到 origin/$Branch"
  git push -u origin $Branch
  if ($LASTEXITCODE -ne 0) { throw "git push 失败，请查看上方 git 输出" }
} else {
  Write-Host "已跳过 push（-SkipPush）"
}

Hou-Step "结果核对"
Write-Host "--- git status ---"
git status --short
Write-Host "--- 最近提交 ---"
git log --oneline -5
Write-Host "--- 远程分支 ---"
git ls-remote --heads origin
Write-Host "完成"
