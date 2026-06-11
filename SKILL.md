---
name: wechat-layout
description: 把任意文章（Markdown、Word/docx 文本、聊天稿、专访稿）排版成可直接粘贴进微信公众号后台的 HTML。当用户说「排版公众号」「微信稿」「公众号排版」「做成公众号文章」「wechat layout」「把这篇专访 / 营销文 / 推文 排版」时使用。产出 4 份文件：浏览器预览版、带「一键复制」按钮的安全版、纯正文片段、占位清单。支持两种文体：marketing（营销文，01/02/03 章节 + 列表盒 + 引用框 + 关键词金色高亮）和 interview（专访体，金句标题 + Q&A 对话 + 克制风格）。
---

# WeChat Layout Skill

把文章变成可粘贴进微信公众号后台的 HTML，不被微信编辑器吃掉样式。

## 何时使用

用户给你一段文章 / 一份 docx / 一段聊天稿 + 一句类似下面的话：

- 「帮我把这篇排成公众号文章」
- 「按之前的营销文风格排版」
- 「按专访体排版这个 docx」
- 「公众号排版 + 一键复制」

## 工作流

1. **拿到内容**。如果是 docx，把它解压后从 `word/document.xml` 提取段落（docx 本质是 zip）。如果是其他格式，直接读文本。
2. **判断文体**。看下表：

| 内容特征 | 选 |
|---------|----|
| 角色对话（"问：…/答：…"）、人物专访、记者+受访者来回 | `style: interview` |
| 产品介绍、动员文、活动通知、有列表/数据/卖点 | `style: marketing`（默认） |

3. **写一份 markdown** 到任意工作目录（推荐 `<工作目录>/wechat-draft.md`）。开头加 frontmatter：

   ```markdown
   ---
   style: marketing          # 或 interview
   tagline: …副标题/口号…    # 可选，hero 底部下划线那句；不写用默认
   kicker: AI|可以创作…|真人|。  # 可选，hero 顶部口号；| 分段，偶数段着金色
   highlights: [AI, 真人]    # 可选，全文金色高亮关键词；interview 默认空
   topic: 元相新生人物专访    # 可选，interview 模式顶部黑底类目小标签
   ---
   # 主标题

   副标题：…可选…

   正文段落…

   ## 一级章节
   …
   ```

4. **跑 generator**：

   ```powershell
   node <skill-dir>/scripts/generate.js --input <draft.md> --out <output-dir>
   ```

5. **跑兼容性检查**确认 fragment 不含微信编辑器会吃掉的标签/样式：

   ```powershell
   node <skill-dir>/scripts/check_fragment.js <output-dir>/wechat-copy-fragment.html
   ```

6. **告诉用户产物**：四个文件、用 `wechat-copy-safe.html` 复制粘贴到公众号后台。可选起预览服务：

   ```powershell
   node <skill-dir>/scripts/serve.js --dir <output-dir> --port 8765
   ```

   然后打开 http://127.0.0.1:8765/wechat-copy-safe.html

## 产物

| 文件 | 用途 |
|------|------|
| `wechat-layout.html` | 浏览器看排版 |
| `wechat-copy-safe.html` | **带「一键复制」按钮，发文用这个** |
| `wechat-copy-fragment.html` | 纯正文片段（备用） |
| `placeholders.md` | 图片 / 小程序 / 二维码占位清单（需在公众号后台手动插入） |

## Markdown 语法

| 语法 | 渲染 |
|------|------|
| `# 标题` | 文章主标题 |
| `副标题：…` | hero 副标题（下划线小字） |
| `## 章节名` | marketing 体：`01 章节名` 橙红条；interview 体：金线下划线 |
| `## "金句..."` | interview 体专属：左引号 + 加粗一句话（中文弯引号 `"`「」 都能识别） |
| `### 小标题` | 黄色下划线小标题 |
| `**重点**` | 加粗 |
| `- 列表项` | 编号橙边列表盒 |
| `<text>**占位文字**</text>` | 灰边占位卡（图片 / 小程序 / 二维码） |
| `<quote-container>...</quote-container>` | 橙色边框引用框 |
| `---` 或 `____` | 横线 |
| `<!-- 注释 -->` | 占位（注释内容会进 placeholders.md） |

## 视觉规则

两种模式共用：

- 正文 16px，行高 ~2em，黑或近黑色
- 装饰要克制，不为了「看起来设计」而堆模块；信息层级、留白、序号一致性比花哨重要
- 不可复制元素（图片、小程序、二维码）一律留占位，绝不嵌进 HTML

**marketing 模式（默认）**：

- Hero：kicker 口号（金黑相间） + 大橙红标题 + 黑色加粗下划线 tagline
- 章节：`01 章节名` 黑底 + 橙红粗下划线
- 关键词：默认 `AI`、`真人` 金色（可改）
- 适合产品介绍、动员文、长营销文

**interview 模式**：

- Hero：黑底小类目标签 + 大黑色标题 + 灰色 tagline + 短金线
- `## "金句..."`：左引号符 + 加粗一句话 + 细灰线，无序号
- 关键词高亮默认关闭（克制风格）
- 适合专访、人物报道

## 安全 / 兼容

- Body 标签限：`section` `p` `span` `strong` `br` `hr`
- 仅内联 `style`；禁止 `script` `style` `link` `iframe` `svg` `canvas` `video` `flex` `grid` `position:fixed/sticky`
- 跑 `scripts/check_fragment.js` 校验
- 详见 `references/wechat-compatibility.md`

## 示例

skill 自带三个完整 markdown 示例，可作为 frontmatter 和段落标记的参考模板：

- `examples/marketing-short.md` — 短营销文（含占位、列表、引用框）
- `examples/marketing-long.md` — 长营销文（内容多、章节多）
- `examples/interview.md` — 专访体（金句 H2 + Q&A）

## 安装到 Claude Code

```powershell
# 全局安装（所有项目可用）
Copy-Item -Recurse -Force <这个 skill 目录> $env:USERPROFILE\.claude\skills\wechat-layout

# 项目内安装（只在当前项目可用）
Copy-Item -Recurse -Force <这个 skill 目录> .claude\skills\wechat-layout
```

安装后任何 Claude Code 会话里说「帮我把这段排成公众号文章」就会自动调用本 skill。
