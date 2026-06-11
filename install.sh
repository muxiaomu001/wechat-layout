#!/usr/bin/env bash
# wechat-layout skill 安装脚本（Mac / Linux / Git Bash）
#
# 用法：
#   ./install.sh                  # 默认：装到 ~/.claude/skills 和 ~/.codex/skills（推荐）
#   ./install.sh --claude-only    # 只装 Claude Code
#   ./install.sh --codex-only     # 只装 Codex
#   ./install.sh --project        # 只装到当前目录的 .claude/skills/（项目级）

set -e

SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_NAME="wechat-layout"

# 决定要装哪些目标
TARGETS=()
LABELS=()

case "$1" in
    --project)
        TARGETS+=("$(pwd)/.claude/skills")
        LABELS+=("项目内 Claude Code（.claude/skills/）")
        ;;
    --claude-only)
        TARGETS+=("$HOME/.claude/skills")
        LABELS+=("全局 Claude Code（~/.claude/skills/）")
        ;;
    --codex-only)
        TARGETS+=("$HOME/.codex/skills")
        LABELS+=("全局 Codex（~/.codex/skills/）")
        ;;
    *)
        TARGETS+=("$HOME/.claude/skills")
        LABELS+=("全局 Claude Code（~/.claude/skills/）")
        TARGETS+=("$HOME/.codex/skills")
        LABELS+=("全局 Codex（~/.codex/skills/）")
        ;;
esac

echo
echo "安装 wechat-layout skill"
echo "  来源: $SOURCE_DIR"
echo

for i in "${!TARGETS[@]}"; do
    ROOT="${TARGETS[$i]}"
    LABEL="${LABELS[$i]}"
    TARGET_DIR="$ROOT/$SKILL_NAME"

    echo "→ $LABEL"
    echo "  目标: $TARGET_DIR"

    mkdir -p "$ROOT"
    [[ -d "$TARGET_DIR" ]] && rm -rf "$TARGET_DIR"
    cp -R "$SOURCE_DIR" "$TARGET_DIR"
    echo "  ✅ 完成"
    echo
done

echo "安装完成。在 Claude Code 或 Codex 任意会话里说："
echo "  '帮我把这段排成公众号文章'"
echo "  '按专访体排版这个 docx'"
echo "就会自动调用 skill。"
echo
