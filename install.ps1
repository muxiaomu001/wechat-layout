# wechat-layout skill 安装脚本（Windows / PowerShell）
#
# 用法：
#   ./install.ps1                 # 默认：装到 ~/.claude/skills 和 ~/.codex/skills（推荐）
#   ./install.ps1 -ClaudeOnly     # 只装 Claude Code
#   ./install.ps1 -CodexOnly      # 只装 Codex
#   ./install.ps1 -Project        # 只装到当前目录的 .claude/skills/（项目级）

param(
    [switch]$ClaudeOnly,
    [switch]$CodexOnly,
    [switch]$Project
)

$ErrorActionPreference = "Stop"
$SourceDir = $PSScriptRoot
$SkillName = "wechat-layout"

# 决定要装哪些目标
$Targets = @()
if ($Project) {
    $Targets += @{ Root = Join-Path -Path (Get-Location) -ChildPath ".claude\skills"; Label = "项目内 Claude Code（.claude/skills/）" }
} elseif ($ClaudeOnly) {
    $Targets += @{ Root = Join-Path -Path $env:USERPROFILE -ChildPath ".claude\skills"; Label = "全局 Claude Code（~/.claude/skills/）" }
} elseif ($CodexOnly) {
    $Targets += @{ Root = Join-Path -Path $env:USERPROFILE -ChildPath ".codex\skills"; Label = "全局 Codex（~/.codex/skills/）" }
} else {
    $Targets += @{ Root = Join-Path -Path $env:USERPROFILE -ChildPath ".claude\skills"; Label = "全局 Claude Code（~/.claude/skills/）" }
    $Targets += @{ Root = Join-Path -Path $env:USERPROFILE -ChildPath ".codex\skills"; Label = "全局 Codex（~/.codex/skills/）" }
}

Write-Host ""
Write-Host "安装 wechat-layout skill" -ForegroundColor Cyan
Write-Host "  来源：$SourceDir"
Write-Host ""

foreach ($t in $Targets) {
    $TargetDir = Join-Path -Path $t.Root -ChildPath $SkillName
    Write-Host "→ $($t.Label)"
    Write-Host "  目标：$TargetDir"

    if (-not (Test-Path $t.Root)) {
        New-Item -ItemType Directory -Path $t.Root -Force | Out-Null
    }
    if (Test-Path $TargetDir) {
        Remove-Item -Recurse -Force $TargetDir
    }
    Copy-Item -Recurse -Force $SourceDir $TargetDir
    Write-Host "  ✅ 完成" -ForegroundColor Green
    Write-Host ""
}

Write-Host "安装完成。在 Claude Code 或 Codex 任意会话里说："
Write-Host "  '帮我把这段排成公众号文章'"
Write-Host "  '按专访体排版这个 docx'"
Write-Host "就会自动调用 skill。"
Write-Host ""
