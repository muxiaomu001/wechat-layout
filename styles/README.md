# 风格目录

这里每个文件夹是一个**排版风格**。文章在 frontmatter 里通过 `style: <文件夹名>` 引用。

## 内置风格

| 文件夹 | 名称 | 适合内容 |
|--------|------|---------|
| [`marketing/`](./marketing/) | 营销文 | 产品介绍、动员文、有清晰卖点列表、长营销文 |
| [`interview/`](./interview/) | 人物专访 | Q&A 形式、人物深度报道、调性克制 |

## 加新风格（3 步）

### 1. 复制一份当模板

```bash
cp -r marketing my-tech-style
```

### 2. 改 `style.json`

打开 `my-tech-style/style.json`，按需要改 colors、hero、chapter、highlights。每个字段的含义见下文「字段说明」。

### 3. 在文章里用

```markdown
---
style: my-tech-style
---
# 你的标题
...
```

跑 `node scripts/generate.js --input article.md --out dist` 就用新风格了。

## 风格保存在哪？

generator 按这个顺序查找：

1. `--style-dir <path>` 指定的目录（命令行优先级最高）
2. **当前工作目录的 `./styles/<name>/`**（项目级，推荐你自己的风格放这里）
3. **skill 安装目录的 `styles/<name>/`**（内置风格在这里）

**推荐做法**：

- 自己的私房风格 → 放当前项目的 `./styles/<name>/`，跟着项目走
- 想全局共享 → 放 `~/.wechat-layout-styles/<name>/`，然后用 `--style-dir ~/.wechat-layout-styles` 引用
- 公开贡献给所有人 → PR 到这个仓库的 `styles/` 目录

## 字段说明

完整 schema（按 `marketing/style.json` 为参考）：

```json
{
  "name": "marketing",              // ← 必须与文件夹名一致
  "display_name": "营销文",         // ← AI 给用户看时用的中文名
  "description": "适合产品介绍...",  // ← 一句话说明，AI 推荐时用
  "suitable_for": [                  // ← 适用场景清单，AI 判断要不要推荐这种
    "产品介绍 / 新品发布",
    "动员文 / 行动呼吁"
  ],

  "colors": {
    "accent": "rgb(214,168,65)",       // 强调金色（关键词高亮、装饰线）
    "primary": "rgb(249,110,87)",      // 主品牌色（标题、章节）
    "primary_soft": "rgba(255,129,36,0.09)",  // 主色淡背景
    "primary_border": "rgb(255,129,36)",       // 主色边框
    "text": "#000",                    // 正文黑
    "text_soft": "rgb(62,62,62)",      // section 容器文字色
    "muted": "#666",                   // 次要灰文字
    "underline_yellow": "rgb(248,206,64)",      // 副标题、subheading 黄下划线
    "divider": "rgba(0,0,0,0.1)",      // 横线分隔色
    "placeholder_bg": "#fafafa",       // 占位卡背景
    "placeholder_border": "#d9d9d9",   // 占位卡虚线边
    "placeholder_text": "rgb(217,33,66)",       // 占位卡文字色
    "placeholder_highlight": "rgb(255,254,213)", // 占位卡高亮底色
    "topic_chip_bg": "rgb(60,60,60)"   // hero topic-chip 黑底背景
  },

  "hero": {
    "template": "kicker-tagline",      // hero 类型：kicker-tagline | topic-chip | minimal
    "default_kicker": "AI|创作|真人|。",         // 顶部口号（kicker-tagline 用，| 分段奇偶交替金/黑）
    "default_tagline": "副口号文字",   // 底部下划线一句话
    "default_topic": "",                // hero topic-chip 用的黑底小标签
    "title_size": "26px",               // 标题字号
    "title_color": null                 // 标题色，null 用 primary
  },

  "chapter": {
    "template": "numbered-bar",         // 章节类型：numbered-bar | underline-accent
    "show_number": true,                // 是否显示 01/02 序号（仅 numbered-bar）
    "font_size": "24px"
  },

  "pull_quote": {
    "enabled": false,                   // 是否识别 ## "金句..." 为 pull-quote
    "template": "left-quote",
    "font_size": "19px"
  },

  "subheading": {
    "template": "yellow-underline"      // 目前只有这一种
  },

  "highlights": ["AI", "真人"]          // 全文金色高亮的关键词
}
```

## hero / chapter 模板对照

### hero.template

| 值 | 视觉效果 | 适合 |
|----|---------|------|
| `kicker-tagline` | 顶部金黑相间口号 + 大主色标题 + 加粗下划线 tagline | 营销文 |
| `topic-chip` | 顶部黑底小标签 + 大黑标题 + 灰色 tagline + 短金线 | 专访、严肃报道 |
| `minimal` | 只有大标题 + 可选 tagline | 极简风、学术、深度文 |

### chapter.template

| 值 | 视觉效果 | 适合 |
|----|---------|------|
| `numbered-bar` | `01 标题` + 主色 6px 粗下划线 | 营销文（卖点清晰） |
| `underline-accent` | 章节文字 + 2px accent 细下划线 | 专访、克制风格 |

## frontmatter 覆盖

风格文件里写的 `default_kicker` / `default_tagline` / `default_topic` / `highlights` 都可以在文章 frontmatter 里覆盖：

```yaml
---
style: marketing
kicker: 数据|不会说谎|但|可能误导你|。  # 覆盖该风格的默认 kicker
tagline: 这是一篇关于数据陷阱的指南。   # 覆盖默认 tagline
highlights: [数据, 陷阱]               # 覆盖高亮关键词
---
```

这样不用改风格本身就能针对特定文章微调。

## 临时风格（内联 JSON）

不想创建文件夹？frontmatter 里直接写整个 style 对象：

```yaml
---
style: {"name":"adhoc","colors":{"accent":"#0066cc","primary":"#0a2540","text":"#000","text_soft":"#333","muted":"#666","primary_soft":"rgba(10,37,64,0.06)","primary_border":"#0a2540","underline_yellow":"#f8ce40","divider":"rgba(0,0,0,0.08)","placeholder_bg":"#fafafa","placeholder_border":"#d9d9d9","placeholder_text":"#0a2540","placeholder_highlight":"#fffed5","topic_chip_bg":"#0a2540"},"hero":{"template":"topic-chip"},"chapter":{"template":"underline-accent","show_number":false},"pull_quote":{"enabled":false},"highlights":["数据"]}
---
```

AI（skill）就是用这种方式临时跑你新风格的样稿，看完认可后再用 `--save-style <name>` 持久化。

## 命令行：保存内联风格

```bash
node scripts/generate.js \
  --input article.md \
  --out dist \
  --save-style tech-deep      # ← 把 article.md 的内联 style 保存为 ./styles/tech-deep/style.json
```

下次直接 `style: tech-deep` 就能用。
