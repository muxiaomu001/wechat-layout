# WeChat Editor Compatibility Notes

## Safer Body Tags

- `section`
- `p`
- `span`
- `strong`
- `br`
- `hr`
- `img` only after images are uploaded or inserted through the WeChat editor

## Risky Or Unsupported In Copy Fragments

- `script`, `style`, `link`, `iframe`, `svg`, `canvas`, `video`
- Page shell tags: `html`, `head`, `body`, `main`
- Complex layout CSS: `display:flex`, `display:grid`, `position:fixed`, `position:sticky`
- External images that are not uploaded to WeChat media storage
- Mini-program cards represented as raw HTML

## Output Rules

- Keep copy fragments self-contained with inline styles.
- Use placeholders for mini-program cards, images, QR codes, and embedded media.
- Provide a separate `placeholders.md` so the publisher can replace each placeholder in the WeChat editor.
- Keep a browser preview separate from the actual copy fragment.

