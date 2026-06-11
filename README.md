# wechat-layout

把任意 Markdown / Word / 聊天稿排版成**可直接粘贴进微信公众号后台**的 HTML，不被微信编辑器吃掉样式。

支持两种文体：

- **marketing**（营销文）：`01/02/03` 章节 + 列表盒 + 引用框 + 关键词金色高亮
- **interview**（专访体）：金句标题 + Q&A 对话 + 克制风格

可作为 [Agent Skill](https://docs.claude.com/en/docs/claude-code/agent-skills) 装到 **Claude Code** 和 **Codex**，也可以当独立 CLI 用。

---

## 装到 AI 助手（推荐）

装好后，在 Claude Code 或 Codex 任意会话里说一句**「帮我把这段排成公众号文章」**，AI 就会自动写 markdown、跑 generator、给你产物链接。无需记任何命令。

### Mac / Linux / Git Bash

```bash
git clone https://github.com/muxiaomu001/wechat-layout.git
cd wechat-layout
chmod +x install.sh
./install.sh
```

默认装到 `~/.claude/skills/wechat-layout/` **和** `~/.codex/skills/wechat-layout/`。

可选参数：

```bash
./install.sh --claude-only   # 只装 Claude Code
./install.sh --codex-only    # 只装 Codex
./install.sh --project       # 装到当前项目的 .claude/skills/（项目级）
```

### Windows / PowerShell

```powershell
git clone https://github.com/muxiaomu001/wechat-layout.git
cd wechat-layout
./install.ps1
```

可选参数：

```powershell
./install.ps1 -ClaudeOnly   # 只装 Claude Code
./install.ps1 -CodexOnly    # 只装 Codex
./install.ps1 -Project      # 装到当前项目的 .claude/skills/（项目级）
```

### 验证安装

在新的 Claude Code / Codex 会话里输入：

> 「帮我把这段排成公众号文章：（贴一段文字）」

AI 应该会主动调用 wechat-layout skill，输出 4 份文件路径。

---

## 当独立 CLI 用（不依赖 AI）

```bash
# 1. 准备一份 markdown（参考 examples/ 里的三个示例）
cp examples/marketing-short.md my-article.md
# ...编辑 my-article.md...

# 2. 跑生成器
node scripts/generate.js --input my-article.md --out dist

# 3.（可选）检查兼容性
node scripts/check_fragment.js dist/wechat-copy-fragment.html

# 4.（可选）起本地预览服务
node scripts/serve.js --dir dist --port 8765
# 浏览器打开 http://127.0.0.1:8765/wechat-copy-safe.html
```

---

## 产物说明

每次生成会输出 4 个文件：

| 文件 | 用途 |
|------|------|
| `wechat-layout.html` | 浏览器预览版（看排版好不好看） |
| **`wechat-copy-safe.html`** | **带「一键复制」按钮——发文用这个** |
| `wechat-copy-fragment.html` | 纯正文片段（备用） |
| `placeholders.md` | 图片 / 小程序 / 二维码占位清单（需在公众号后台手动插入） |

**发文流程**：用浏览器打开 `wechat-copy-safe.html` → 点橙色「复制正文到剪贴板」按钮 → 切到公众号后台编辑器粘贴 → 按 `placeholders.md` 补图、小程序卡、二维码。

---

## Markdown 语法速查

```markdown
---
style: marketing            # 或 interview
tagline: …副标题…           # 可选，hero 副标题
kicker: AI|创作|真人|。     # 可选，hero 顶部口号（marketing），| 分段
highlights: [AI, 真人]      # 可选，全文金色高亮关键词
topic: 行业人物专访          # 可选，interview hero 黑底小标签
---
# 主标题
副标题：…可选…

## 一级章节            # marketing → 01 章节橙红条；interview → 金线下划线
## "金句…"             # interview 体专属：左引号 + 加粗一句话
### 三级小标题         # 黄色下划线
**重点**               # 加粗
- 列表项               # 橙边列表盒
<text>**占位文字**</text>            # 灰边占位卡（图、小程序、二维码）
<quote-container>…</quote-container> # 橙色边框引用框
---                     # 横线
```

完整示例见 [`examples/`](./examples/) 目录：

- [`marketing-short.md`](./examples/marketing-short.md) — 短营销文
- [`marketing-long.md`](./examples/marketing-long.md) — 长营销文（章节多、装饰元素全）
- [`interview.md`](./examples/interview.md) — 人物专访体

---

## 兼容性原则

微信公众号编辑器粘贴时会清洗 HTML，本工具产物只用：

- 标签：`section` `p` `span` `strong` `br` `hr`
- 样式：**仅内联** `style`
- 禁止：`script` `style` `link` `iframe` `svg` `canvas` `video` `flex` `grid` `position:fixed/sticky` `class/id`

`scripts/check_fragment.js` 会自动校验产物是否符合。详见 [`references/wechat-compatibility.md`](./references/wechat-compatibility.md)。

---

## 设计哲学

- **零依赖**：Node 18+ 即可，无 npm install
- **微信优先**：装饰服务于"能安全粘贴"，不为了好看就堆 flex/grid
- **可复用**：把已沉淀的排版经验做成 skill，AI 助手和人都能用

---

## 维护与贡献

源码组织：

```
wechat-layout/
├── SKILL.md             # Agent skill 元信息 + 触发指令
├── README.md            # 你正在看的这份
├── LICENSE              # MIT
├── install.ps1 / install.sh   # 安装到 ~/.claude / ~/.codex
├── scripts/
│   ├── generate.js      # 核心生成器（无外部依赖）
│   ├── serve.js         # 本地预览服务
│   └── check_fragment.js # 微信兼容性检查
├── examples/            # 三种文体的完整 markdown 模板
└── references/          # 给 AI 看的兼容性参考
```

欢迎 issue / PR。

---

## License

[MIT](./LICENSE) © muxiaomu001
