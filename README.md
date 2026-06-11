# wechat-layout

> 一位资深市场 / 营销 / 新媒体专家，住在你的 AI 助手里。

把任意 Markdown / Word / 聊天稿排版成**可直接粘贴进微信公众号后台**的 HTML——同时具备一位专家的判断力：看完内容自己判断用什么风格、为什么合适，必要时还能给你设计一种新风格。

---

## 这不是一个工具，是一位"专家"

装上后，在 Claude Code 或 Codex 任意会话里贴一段文字，说一句：

> 「帮我排版成公众号文章」

接下来发生的是这样的对话：

> 看完你的内容，这是一篇产品动员文 + 4 个核心卖点。
>
> 我推荐用 **marketing 风格**——`01/02/03` 章节序号 + 橙边列表盒能把 4 个卖点的节奏拍出来。interview 不合适，它的金句 H2 是为人物专访设计的。
>
> 我现在按 marketing 跑一份给你看？

如果现有的两套风格都不太贴，**专家会主动建议一个新风格**：

> 你这篇是技术深度拆解 + 大量数据。现有两种都不太贴。
>
> 我建议新做一个 `tech-deep-report` 风格：深蓝 + 灰主调、章节用名字不用 01 序号、关键数字加重点高亮、装饰克制。
>
> 我按这个跑一份样稿给你看。看完认可的话，再问你要不要保存为永久风格（以后说 `style: tech-deep-report` 就能直接用）。

**核心理念**：

- 专家**只管排版**，文案一字不改
- 专家**有主见**，给你明确推荐 + 理由，不是丢一堆选项让你挑
- **最终选择权在你**：你说"按你说的"就走，说"不"就调
- 新风格可以**保存为永久模板**，下次直接用

---

## 内置风格

| 风格 | 适合 |
|------|------|
| `marketing` 营销文 | 产品介绍、动员文、有清晰卖点列表、长营销文 |
| `interview` 人物专访 | Q&A 形式、人物深度报道、调性克制 |

未来你（或 AI）可以加任意新风格——文件夹 + JSON，详见 [`styles/README.md`](./styles/README.md)。

---

## 安装到 AI 助手（推荐）

装好后，Claude Code / Codex 都能用。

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

可选参数 `-ClaudeOnly` / `-CodexOnly` / `-Project`。

### 验证安装

新开一个 Claude Code / Codex 会话，贴一段文字，说：

> 「帮我把这段排成公众号文章」

AI 就会自动以"专家"身份接管，给你推荐 + 样稿。

---

## 产物说明

每次排版输出 4 份文件到你指定的目录：

| 文件 | 用途 |
|------|------|
| `wechat-layout.html` | 浏览器预览版（看排版好不好看） |
| **`wechat-copy-safe.html`** | **带「一键复制」按钮——发文用这个** |
| `wechat-copy-fragment.html` | 纯正文片段（备用） |
| `placeholders.md` | 图片 / 小程序 / 二维码占位清单（需在公众号后台手动插入） |

**发文流程**：浏览器打开 `wechat-copy-safe.html` → 点「复制正文到剪贴板」按钮 → 切到公众号后台编辑器粘贴 → 按 `placeholders.md` 补图、小程序卡、二维码。

---

## 当独立 CLI 用（不依赖 AI）

```bash
# 1. 写一份 markdown（参考 examples/ 里的三个示例）
cp examples/marketing-short.md my-article.md
# ...编辑 my-article.md...

# 2. 跑生成器
node scripts/generate.js --input my-article.md --out dist

# 3.（可选）检查微信兼容性
node scripts/check_fragment.js dist/wechat-copy-fragment.html

# 4.（可选）起本地预览服务
node scripts/serve.js --dir dist --port 8765
```

---

## 加新风格

最常见的两种场景：

### 场景 A：你自己想加一个新风格

```bash
# 1. 复制内置风格当模板
cp -r styles/marketing styles/my-style

# 2. 改 styles/my-style/style.json 里的 colors / hero / chapter
# 字段说明：./styles/README.md

# 3. 在文章里用
echo "---" > article.md
echo "style: my-style" >> article.md
echo "---" >> article.md
echo "# 你的标题" >> article.md
# ...
node scripts/generate.js --input article.md --out dist
```

### 场景 B：让 AI 专家设计一个新风格

直接在 Claude Code / Codex 里说：

> 「这篇内容现有风格都不太贴，你帮我设计一个新风格」

AI 会用内联 JSON 给你跑一份样稿，看完认可后用 `--save-style <name>` 保存成永久风格。完整流程见 [`SKILL.md`](./SKILL.md)。

完整的风格字段文档：[**styles/README.md**](./styles/README.md)

---

## Markdown 语法速查

```markdown
---
style: marketing            # 引用风格名
tagline: …副标题…           # 可选，覆盖风格默认副标
kicker: AI|创作|真人|。     # 可选，覆盖风格默认顶部口号
topic: 人物专访              # 可选，覆盖 hero topic-chip 黑底小标签
highlights: [AI, 真人]      # 可选，覆盖全文金色高亮关键词
---
# 主标题
副标题：…可选…

## 一级章节           # marketing → 01 章节橙红条；interview → 金线下划线
## "金句…"            # interview 体专属：左引号 + 加粗一句话
### 三级小标题        # 黄色下划线
**重点**              # 加粗
- 列表项              # 橙边列表盒
<text>**占位文字**</text>            # 灰边占位卡（图、小程序、二维码）
<quote-container>…</quote-container> # 橙色边框引用框
---                    # 横线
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

## 项目结构

```
wechat-layout/
├── SKILL.md             # Agent skill 元信息 + 触发指令（AI 专家人格设定）
├── README.md            # 你正在看的这份
├── LICENSE              # MIT
├── install.ps1 / install.sh   # 安装到 ~/.claude / ~/.codex
├── scripts/
│   ├── generate.js      # 核心生成器（数据驱动，从 styles/<name>/style.json 读配置）
│   ├── serve.js         # 本地预览服务
│   └── check_fragment.js # 微信兼容性检查
├── styles/              # 风格目录（每个文件夹一个风格）
│   ├── README.md        # 怎么加新风格
│   ├── marketing/style.json
│   └── interview/style.json
├── examples/            # 三种文体的完整 markdown 模板
└── references/          # 给 AI 看的兼容性参考
```

---

## 设计哲学

- **专家 > 工具**：你和它对话，它给你专业建议，而不是让你查参数手册
- **零依赖**：Node 18+ 即可，无 npm install
- **微信优先**：装饰服务于"能安全粘贴"，不为了好看就堆 flex/grid
- **可扩展**：风格 = 数据。加新风格不需要改代码

---

## License

[MIT](./LICENSE) © muxiaomu001
