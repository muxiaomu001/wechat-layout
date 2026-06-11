#!/usr/bin/env node
//
// wechat-layout generator
//
// Usage:
//   node scripts/generate.js --input article.md --out dist
//
// Optional flags:
//   --style-dir <path>   额外的风格目录（除 skill 内置 styles/ 外）
//   --save-style <name>  把当前文章 frontmatter 里的内联风格保存到 styles/<name>/style.json
//
// 文章 frontmatter 支持：
//   style: marketing           # 字符串 → 加载 styles/marketing/style.json
//   style: {"name":"foo",...}  # 内联 JSON 对象 → 当作完整 style 用
//   tagline / kicker / topic / highlights → 覆盖该 style 的默认值
//

const fs = require("node:fs");
const path = require("node:path");

const SKILL_DIR = path.resolve(__dirname, "..");

const args = parseArgs(process.argv.slice(2));
if (!args.input || !args.out) {
  console.error("Usage: node scripts/generate.js --input <file.md> --out <dir>");
  console.error("Optional: --style-dir <path>   --save-style <name>");
  process.exit(1);
}

const inputPath = path.resolve(args.input);
const outDir = path.resolve(args.out);
const source = fs.readFileSync(inputPath, "utf8").replace(/\r\n/g, "\n");
const { frontmatter, body } = splitFrontmatter(source);

const style = resolveStyle(frontmatter.style, args["style-dir"]);
if (args["save-style"]) {
  saveStyle(args["save-style"], style, args["style-dir"]);
}

const article = parseArticle(body, frontmatter, style);
const contentHtml = renderContent(article, style);
const placeholders = collectPlaceholders(article.blocks);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "wechat-copy-fragment.html"), contentHtml + "\n", "utf8");
fs.writeFileSync(path.join(outDir, "wechat-copy-safe.html"), renderCopySafePage(article, contentHtml), "utf8");
fs.writeFileSync(path.join(outDir, "wechat-layout.html"), renderPreviewPage(article, contentHtml), "utf8");
fs.writeFileSync(path.join(outDir, "placeholders.md"), renderPlaceholders(placeholders), "utf8");

console.log(`Generated ${outDir}`);
console.log(`  style: ${style.name}${style.display_name ? ` (${style.display_name})` : ""}`);

// ============================================================
// 风格加载
// ============================================================

function resolveStyle(styleFromFm, extraStyleDir) {
  if (!styleFromFm) {
    return loadStyleByName("marketing", extraStyleDir);
  }
  if (typeof styleFromFm === "object") {
    return normalizeStyle(styleFromFm);
  }
  const raw = String(styleFromFm).trim();
  if (raw.startsWith("{")) {
    try {
      return normalizeStyle(JSON.parse(raw));
    } catch (e) {
      throw new Error(`内联 style JSON 解析失败: ${e.message}`);
    }
  }
  return loadStyleByName(raw, extraStyleDir);
}

function loadStyleByName(name, extraStyleDir) {
  const searchDirs = [];
  if (extraStyleDir) searchDirs.push(path.resolve(extraStyleDir));
  searchDirs.push(path.join(process.cwd(), "styles"));
  searchDirs.push(path.join(SKILL_DIR, "styles"));

  for (const dir of searchDirs) {
    const candidate = path.join(dir, name, "style.json");
    if (fs.existsSync(candidate)) {
      const raw = JSON.parse(fs.readFileSync(candidate, "utf8"));
      return normalizeStyle(raw);
    }
  }
  throw new Error(
    `找不到风格 "${name}"。已搜索：\n  ${searchDirs.map((d) => path.join(d, name, "style.json")).join("\n  ")}`,
  );
}

function normalizeStyle(s) {
  const defaults = defaultStyle();
  const merged = {
    ...defaults,
    ...s,
    colors: { ...defaults.colors, ...(s.colors || {}) },
    hero: { ...defaults.hero, ...(s.hero || {}) },
    chapter: { ...defaults.chapter, ...(s.chapter || {}) },
    pull_quote: { ...defaults.pull_quote, ...(s.pull_quote || {}) },
    subheading: { ...defaults.subheading, ...(s.subheading || {}) },
  };
  if (!Array.isArray(merged.highlights)) merged.highlights = [];
  return merged;
}

function defaultStyle() {
  return {
    name: "default",
    colors: {
      accent: "rgb(214,168,65)",
      primary: "rgb(249,110,87)",
      primary_soft: "rgba(255,129,36,0.09)",
      primary_border: "rgb(255,129,36)",
      text: "#000",
      text_soft: "rgb(62,62,62)",
      muted: "#666",
      underline_yellow: "rgb(248,206,64)",
      divider: "rgba(0,0,0,0.1)",
      placeholder_bg: "#fafafa",
      placeholder_border: "#d9d9d9",
      placeholder_text: "rgb(217,33,66)",
      placeholder_highlight: "rgb(255,254,213)",
      topic_chip_bg: "rgb(60,60,60)",
    },
    hero: { template: "minimal", title_size: "24px" },
    chapter: { template: "numbered-bar", show_number: true, font_size: "24px" },
    pull_quote: { enabled: false, template: "left-quote", font_size: "19px" },
    subheading: { template: "yellow-underline" },
    highlights: [],
  };
}

function saveStyle(name, style, extraStyleDir) {
  const root = extraStyleDir ? path.resolve(extraStyleDir) : path.join(process.cwd(), "styles");
  const dir = path.join(root, name);
  fs.mkdirSync(dir, { recursive: true });
  const toWrite = { ...style, name };
  fs.writeFileSync(path.join(dir, "style.json"), JSON.stringify(toWrite, null, 2) + "\n", "utf8");
  console.log(`Saved style to ${path.join(dir, "style.json")}`);
}

// ============================================================
// Markdown 解析
// ============================================================

function parseArgs(argv) {
  const parsed = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--")) {
      parsed[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return parsed;
}

function splitFrontmatter(text) {
  if (!text.startsWith("---\n")) return { frontmatter: {}, body: text };
  const end = text.indexOf("\n---\n", 4);
  if (end < 0) return { frontmatter: {}, body: text };
  const raw = text.slice(4, end);
  const body = text.slice(end + 5);
  const fm = {};
  for (const line of raw.split("\n")) {
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1];
    let value = m[2].trim();
    if (value === "false" || value === "") {
      fm[key] = false;
    } else if (value === "true") {
      fm[key] = true;
    } else if (value.startsWith("[") && value.endsWith("]")) {
      fm[key] = value.slice(1, -1).split(",").map((s) => s.trim().replace(/^"|"$|^'|'$/g, "")).filter(Boolean);
    } else if (value.startsWith("{") && value.endsWith("}")) {
      try {
        fm[key] = JSON.parse(value);
      } catch {
        fm[key] = value;
      }
    } else {
      fm[key] = value.replace(/^"|"$|^'|'$/g, "");
    }
  }
  return { frontmatter: fm, body };
}

function parseArticle(markdown, frontmatter = {}, style = defaultStyle()) {
  const lines = markdown.split("\n");
  const allowPullQuote = !!(style.pull_quote && style.pull_quote.enabled);

  let title = "";
  let subtitle = "";
  const blocks = [];
  let paragraph = [];
  let quote = null;
  let list = null;
  let table = null;
  let comment = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", text: paragraph.join(" ") });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list && list.items.length) blocks.push(list);
    list = null;
  };
  const flushTable = () => {
    if (table && table.rows.length) blocks.push(table);
    table = null;
  };
  const flushComment = () => {
    if (comment && comment.length) {
      blocks.push({ type: "placeholder", text: normalizePlaceholder(comment.join(" ")) });
    }
    comment = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (comment) {
      if (line.includes("-->")) {
        const beforeEnd = line.split("-->")[0].trim();
        if (beforeEnd) comment.push(beforeEnd);
        flushComment();
      } else if (line) {
        comment.push(line);
      }
      continue;
    }
    if (line.startsWith("<!--")) {
      flushParagraph();
      flushList();
      flushTable();
      const content = line.replace(/^<!--/, "").replace(/-->$/, "").trim();
      if (line.includes("-->")) {
        blocks.push({ type: "placeholder", text: normalizePlaceholder(content) });
      } else {
        comment = content ? [content] : [];
      }
      continue;
    }

    if (line === "<quote-container>") {
      flushParagraph();
      flushList();
      flushTable();
      quote = [];
      continue;
    }
    if (line === "</quote-container>") {
      flushParagraph();
      flushList();
      flushTable();
      blocks.push({ type: "quote", lines: quote || [] });
      quote = null;
      continue;
    }
    if (quote) {
      if (line) quote.push(line);
      continue;
    }

    if (!line) {
      flushParagraph();
      flushList();
      flushTable();
      continue;
    }
    if (line === "---" || /^_{4,}$/.test(line)) {
      flushParagraph();
      flushList();
      flushTable();
      blocks.push({ type: "divider" });
      continue;
    }
    if (line.startsWith("# ")) {
      title = stripInline(line.slice(2));
      continue;
    }
    if (line.startsWith("副标题：")) {
      subtitle = stripInline(line.slice(4));
      continue;
    }
    if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      flushTable();
      const text = stripInline(line.slice(3));
      const isQuote = allowPullQuote && /^[“”‘’「」『』"']/.test(text);
      blocks.push({ type: isQuote ? "pull-quote" : "heading", text });
      continue;
    }
    if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      flushTable();
      blocks.push({ type: "subheading", text: stripInline(line.slice(4)) });
      continue;
    }
    if (/^\|.*\|$/.test(line)) {
      flushParagraph();
      flushList();
      if (/^\|\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line)) continue;
      if (!table) table = { type: "table", rows: [] };
      table.rows.push(line.split("|").map((cell) => cell.trim()).filter(Boolean));
      continue;
    }
    if (line.startsWith("- ")) {
      flushParagraph();
      flushTable();
      if (!list) list = { type: "list", items: [] };
      list.items.push(line.slice(2));
      continue;
    }
    if (/^<text\b/.test(line)) {
      flushParagraph();
      flushList();
      flushTable();
      blocks.push({ type: "placeholder", text: stripInline(line.replace(/<\/?text[^>]*>/g, "")) });
      continue;
    }
    paragraph.push(line);
  }

  flushParagraph();
  flushList();
  flushTable();
  flushComment();
  return {
    title: title || frontmatter.title || "无题",
    subtitle: subtitle || frontmatter.subtitle || "",
    blocks,
    frontmatter,
  };
}

// ============================================================
// 渲染
// ============================================================

function renderContent(article, style) {
  const ctx = buildRenderContext(article, style);
  const chunks = [];
  chunks.push(`<section style="box-sizing:border-box;font-size:16px;color:${ctx.text_soft};text-align:justify;">`);
  chunks.push(renderHero(article, ctx));

  let chapter = 0;
  for (const block of article.blocks) {
    if (block.type === "heading") {
      chapter += 1;
      chunks.push(renderChapter(chapter, block.text, ctx));
    } else if (block.type === "pull-quote") {
      chunks.push(renderPullQuote(block.text, ctx));
    } else if (block.type === "subheading") {
      chunks.push(renderSubheading(block.text, ctx));
    } else if (block.type === "paragraph") {
      chunks.push(renderParagraph(block.text, ctx));
    } else if (block.type === "placeholder") {
      chunks.push(renderPlaceholder(block.text, ctx));
    } else if (block.type === "quote") {
      chunks.push(renderQuote(block.lines, ctx));
    } else if (block.type === "list") {
      chunks.push(renderList(block.items, ctx));
    } else if (block.type === "table") {
      chunks.push(renderTable(block.rows, ctx));
    } else if (block.type === "divider") {
      chunks.push(`<hr style="border-style:solid;border-width:1px 0 0;border-color:${ctx.divider};">`);
    }
  }

  chunks.push("</section>");
  return chunks.join("\n");
}

function buildRenderContext(article, style) {
  const fm = article.frontmatter || {};
  const c = style.colors;
  const highlights = Array.isArray(fm.highlights)
    ? fm.highlights
    : fm.highlights === false
    ? []
    : style.highlights || [];

  return {
    style,
    accent: c.accent,
    primary: c.primary,
    primary_soft: c.primary_soft,
    primary_border: c.primary_border,
    text: c.text,
    text_soft: c.text_soft,
    muted: c.muted,
    underline_yellow: c.underline_yellow,
    divider: c.divider,
    topic_chip_bg: c.topic_chip_bg || "rgb(60,60,60)",
    placeholder_bg: c.placeholder_bg,
    placeholder_border: c.placeholder_border,
    placeholder_text: c.placeholder_text,
    placeholder_highlight: c.placeholder_highlight,
    kicker: fm.kicker !== undefined ? fm.kicker : style.hero.default_kicker,
    tagline: fm.tagline !== undefined ? fm.tagline : style.hero.default_tagline,
    topic: fm.topic !== undefined ? fm.topic : style.hero.default_topic,
    heroTemplate: style.hero.template,
    chapterTemplate: style.chapter.template,
    chapterShowNumber: !!style.chapter.show_number,
    chapterFontSize: style.chapter.font_size || "24px",
    titleSize: style.hero.title_size || "24px",
    titleColor: style.hero.title_color,
    pullQuoteTemplate: style.pull_quote && style.pull_quote.template,
    pullQuoteFontSize: (style.pull_quote && style.pull_quote.font_size) || "19px",
    subheadingTemplate: style.subheading && style.subheading.template,
    highlights,
  };
}

// ----- Hero -----

function renderHero(article, ctx) {
  if (ctx.heroTemplate === "topic-chip") return renderHeroTopicChip(article, ctx);
  if (ctx.heroTemplate === "kicker-tagline") return renderHeroKickerTagline(article, ctx);
  return renderHeroMinimal(article, ctx);
}

function renderHeroKickerTagline(article, ctx) {
  const parts = [];
  if (article.subtitle) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="font-size:14px;color:#333;text-decoration:underline 2px ${ctx.underline_yellow};text-underline-offset:5px;">副标题：${escapeHtml(article.subtitle)}</span></p>`);
  }
  if (ctx.kicker && ctx.kicker !== false) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;">${renderKicker(ctx.kicker, ctx)}</p>`);
  }
  parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="font-size:${ctx.style.hero.title_size || "26px"};color:${ctx.primary};font-weight:bold;">${escapeHtml(article.title)}</span></p>`);
  if (ctx.tagline && ctx.tagline !== false) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="font-size:18px;color:${ctx.text};font-weight:bold;text-decoration:underline;">${escapeHtml(ctx.tagline)}</span></p>`);
  }
  return parts.join("\n");
}

function renderHeroTopicChip(article, ctx) {
  const parts = [];
  if (article.subtitle) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="font-size:14px;color:#333;text-decoration:underline 2px ${ctx.underline_yellow};text-underline-offset:5px;">副标题：${escapeHtml(article.subtitle)}</span></p>`);
  }
  if (ctx.topic) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="display:inline-block;padding:3px 12px;font-size:13px;color:#fff;background:${ctx.topic_chip_bg};letter-spacing:2px;">${escapeHtml(ctx.topic)}</span></p>`);
  }
  const titleColor = ctx.titleColor || ctx.primary;
  parts.push(`<p style="margin:14px 0.5em 6px;padding:0;text-align:center;line-height:1.5;"><span style="font-size:${ctx.titleSize};color:${titleColor};font-weight:bold;">${escapeHtml(article.title)}</span></p>`);
  if (ctx.tagline && ctx.tagline !== false) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="font-size:15px;color:${ctx.muted};">${escapeHtml(ctx.tagline)}</span></p>`);
  }
  parts.push(`<p style="margin:10px 0.5em 22px;padding:0;text-align:center;line-height:1;"><span style="display:inline-block;width:40px;height:2px;background:${ctx.accent};"></span></p>`);
  return parts.join("\n");
}

function renderHeroMinimal(article, ctx) {
  const parts = [];
  if (article.subtitle) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="font-size:14px;color:#333;">副标题：${escapeHtml(article.subtitle)}</span></p>`);
  }
  parts.push(`<p style="margin:14px 0.5em 14px;padding:0;text-align:center;line-height:1.5;"><span style="font-size:${ctx.titleSize};color:${ctx.text};font-weight:bold;">${escapeHtml(article.title)}</span></p>`);
  if (ctx.tagline && ctx.tagline !== false) {
    parts.push(`<p style="margin:0 0.5em 8px;padding:0;text-align:center;line-height:2em;"><span style="font-size:15px;color:${ctx.muted};">${escapeHtml(ctx.tagline)}</span></p>`);
  }
  return parts.join("\n");
}

function renderKicker(kicker, ctx) {
  const segments = String(kicker).split("|");
  return segments.map((seg, i) => {
    const isLast = i === segments.length - 1;
    if (isLast && /^[。.！!？?]+$/.test(seg.trim())) {
      return `<span style="font-size:18px;color:${ctx.muted};">${escapeHtml(seg)}</span>`;
    }
    const isAccent = i % 2 === 0;
    if (isAccent) {
      return `<span style="font-size:18px;color:${ctx.accent};font-weight:bold;">${escapeHtml(seg)}</span>`;
    }
    return `<span style="font-size:18px;color:${ctx.text};font-weight:bold;">${escapeHtml(seg)}</span>`;
  }).join("");
}

// ----- Chapter -----

function renderChapter(index, text, ctx) {
  if (ctx.chapterTemplate === "underline-accent") {
    return `<section style="margin:36px 0.5em 18px;padding:0;line-height:1.5;"><span style="display:inline-block;padding-bottom:6px;border-bottom:2px solid ${ctx.accent};font-size:20px;color:${ctx.text};font-weight:bold;">${escapeHtml(text)}</span></section>`;
  }
  const showNumber = ctx.chapterShowNumber;
  const number = String(index).padStart(2, "0");
  const label = showNumber ? `${number} ${escapeHtml(text)}` : escapeHtml(text);
  return `<section style="margin:28px 0.5em 18px;padding:0;border-bottom:1px solid #000;line-height:1.4;"><span style="display:inline-block;margin-bottom:-1px;border-bottom:6px solid ${ctx.primary};font-size:${ctx.chapterFontSize};color:${ctx.primary};font-weight:bold;">${label}</span></section>`;
}

// ----- Pull quote -----

function renderPullQuote(text, ctx) {
  const stripped = text.replace(/^["「“”‘’]+|["」“”‘’]+$/g, "").trim();
  return `<section style="margin:32px 0.5em 18px;padding:0 0 14px;border-bottom:1px solid ${ctx.divider};line-height:1.6;"><p style="margin:0 0 6px;padding:0;line-height:1;"><span style="font-size:36px;color:${ctx.accent};font-weight:bold;font-family:Georgia,'Times New Roman',serif;">"</span></p><p style="margin:0;padding:0;line-height:1.7;"><span style="font-size:${ctx.pullQuoteFontSize};color:${ctx.primary};font-weight:bold;">${escapeHtml(stripped)}</span></p></section>`;
}

// ----- Subheading -----

function renderSubheading(text, ctx) {
  return `<p style="margin:22px 0.5em 10px;padding:0;line-height:2em;"><span style="font-size:18px;color:${ctx.text};font-weight:bold;text-decoration:underline 2px ${ctx.underline_yellow};text-underline-offset:5px;">${escapeHtml(text)}</span></p>`;
}

// ----- Paragraph -----

function renderParagraph(text, ctx) {
  return `<p style="margin:0 0.5em 10px;padding:0;line-height:2em;color:${ctx.text};">${renderInline(text, ctx)}</p>`;
}

// ----- Placeholder -----

function renderPlaceholder(text, ctx) {
  return `<section style="margin:18px 0.5em;padding:22px 14px;border:1px dashed ${ctx.placeholder_border};text-align:center;line-height:2em;background:${ctx.placeholder_bg};"><span style="font-size:14px;color:#888;">【占位：请在公众号后台插入对应素材】</span><br><span style="font-size:18px;color:${ctx.placeholder_text};font-weight:bold;background-color:${ctx.placeholder_highlight};">${escapeHtml(text)}</span></section>`;
}

// ----- Quote box -----

function renderQuote(lines, ctx) {
  const body = lines.map((line) => `<p style="margin:0 0 8px;padding:0;">${renderInline(line, ctx)}</p>`).join("\n");
  return `<section style="margin:22px 0.5em;padding:16px 18px;border-left:4px solid ${ctx.primary};background:${ctx.primary_soft};line-height:2em;">${body}</section>`;
}

// ----- List -----

function renderList(items, ctx) {
  const body = items.map((item, index) => {
    const number = String(index + 1).padStart(2, "0");
    return `<p style="margin:0 0 8px;padding:0;"><span style="color:${ctx.text};">${number}　${renderInline(item, ctx)}</span></p>`;
  }).join("\n");
  return `<section style="margin:16px 0.5em 22px;padding:16px 18px;border:1px solid ${ctx.primary_border};background:${ctx.primary_soft};line-height:2em;">${body}</section>`;
}

// ----- Table -----

function renderTable(rows, ctx) {
  if (rows.length < 2) return "";
  const [header, ...body] = rows;
  const rendered = body.map((row, index) => {
    const cells = header.map((name, cellIndex) => {
      const value = row[cellIndex] || "";
      return `${escapeHtml(name)}：${renderInline(value, ctx)}`;
    }).join("<br>");
    return `<p style="margin:0 0 10px;padding:0;"><span style="color:${ctx.text};">${String(index + 1).padStart(2, "0")}　${cells}</span></p>`;
  }).join("\n");
  return `<section style="margin:16px 0.5em 22px;padding:16px 18px;border:1px solid ${ctx.primary_border};background:${ctx.primary_soft};line-height:2em;">${rendered}</section>`;
}

// ----- Inline -----

function renderInline(text, ctx) {
  let safe = escapeHtml(text);
  safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const highlights = (ctx && ctx.highlights) || [];
  const accent = (ctx && ctx.accent) || "rgb(214,168,65)";
  for (const word of highlights) {
    if (!word) continue;
    const escaped = escapeHtml(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(escaped, "g");
    safe = safe.replace(re, `<span style="color:${accent};font-weight:bold;">${escapeHtml(word)}</span>`);
  }
  return safe;
}

// ============================================================
// 工具
// ============================================================

function stripInline(text) {
  return text.replace(/\*\*/g, "").replace(/<[^>]+>/g, "").trim();
}

function normalizePlaceholder(text) {
  return stripInline(text)
    .replace(/封面图：?/g, "封面图")
    .replace(/插入/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function collectPlaceholders(blocks) {
  const placeholders = [];
  for (const block of blocks) {
    if (block.type === "placeholder") {
      placeholders.push(block.text);
    }
    if (block.type === "table" && block.rows.length > 1) {
      const [header, ...rows] = block.rows;
      const contentIndex = header.findIndex((cell) => cell.includes("内容"));
      const positionIndex = header.findIndex((cell) => cell.includes("位置"));
      const typeIndex = header.findIndex((cell) => cell.includes("类型"));
      for (const row of rows) {
        const content = stripInline(row[contentIndex] || row.join(" "));
        const position = stripInline(row[positionIndex] || "");
        const type = stripInline(row[typeIndex] || "");
        const parts = [position, content, type].filter(Boolean);
        if (parts.length) placeholders.push(parts.join(" - "));
      }
    }
  }
  return placeholders;
}

function renderPlaceholders(placeholders) {
  if (!placeholders.length) return "# 占位清单\n\n暂无占位。\n";
  return [
    "# 占位清单",
    "",
    "以下素材需要在微信公众号后台手动插入：",
    "",
    ...placeholders.map((item, index) => `${index + 1}. ${item}`),
    "",
  ].join("\n");
}

function renderCopySafePage(article, contentHtml) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>微信复制安全版 - ${escapeHtml(article.title)}</title>
  <style>
    body{margin:0;background:#f6f7f9;font-family:Arial,Helvetica,sans-serif}
    .toolbar{position:sticky;top:0;z-index:10;padding:12px;background:#fff;border-bottom:1px solid #e5e5e5;text-align:center}
    button{border:0;background:#f96e57;color:#fff;padding:10px 18px;font-size:15px;cursor:pointer}
    .hint{margin-left:10px;color:#666;font-size:13px}
    .wrap{max-width:720px;margin:0 auto;background:#fff;padding:24px 0 40px}
  </style>
</head>
<body>
  <div class="toolbar"><button id="copy-rich">复制正文到剪贴板</button><span id="copy-status" class="hint">复制后到微信公众号后台正文区域粘贴</span></div>
  <div class="wrap">${contentHtml}</div>
  <script>
    document.getElementById('copy-rich').addEventListener('click', async () => {
      const content = document.querySelector('.wrap > section');
      const html = content.innerHTML;
      const text = content.innerText;
      const status = document.getElementById('copy-status');
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([text], { type: 'text/plain' })
          })]);
        } else {
          const range = document.createRange();
          range.selectNodeContents(content);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          document.execCommand('copy');
          selection.removeAllRanges();
        }
        status.textContent = '已复制。现在去微信公众号后台正文区域粘贴。';
      } catch {
        status.textContent = '自动复制失败，请手动选中正文区域复制。';
      }
    });
  </script>
</body>
</html>
`;
}

function renderPreviewPage(article, contentHtml) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(article.title)}</title>
  <style>
    body{margin:0;background:#f6f7f9;font-family:Arial,Helvetica,sans-serif}
    main{max-width:720px;margin:0 auto;background:#fff;padding:24px 0 40px}
  </style>
</head>
<body><main>${contentHtml}</main></body>
</html>
`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
