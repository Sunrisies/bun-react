import { marked } from "marked"

// Only document markup is retained; raw scripts, event handlers and embedded pages are discarded.
export function markdownDocument(
  markdown: string,
  title: string,
  size: string,
  orientation: string,
  margin: number,
  font: number,
) {
  const doc = new DOMParser().parseFromString(
    marked.parse(markdown, { async: false, gfm: true }),
    "text/html",
  )
  const allowed = new Set(
    "P H1 H2 H3 H4 H5 H6 UL OL LI STRONG EM DEL BLOCKQUOTE PRE CODE TABLE THEAD TBODY TR TH TD A IMG HR BR INPUT".split(
      " ",
    ),
  )
  for (const el of Array.from(doc.body.querySelectorAll("*")).reverse()) {
    if (!allowed.has(el.tagName)) {
      el.remove()
      continue
    }
    const href = el.getAttribute("href")
    const src = el.getAttribute("src")
    const alt = el.getAttribute("alt") || ""
    const checked = el.hasAttribute("checked")
    for (const attr of Array.from(el.attributes)) el.removeAttribute(attr.name)
    if (el.tagName === "A" && href && /^(https?:|mailto:|#)/i.test(href))
      el.setAttribute("href", href)
    if (el.tagName === "IMG") {
      el.setAttribute("alt", alt)
      if (src && /^(https?:\/\/|data:image\/(png|jpeg|gif|webp);base64,)/i.test(src))
        el.setAttribute("src", src)
    }
    if (el.tagName === "INPUT") {
      el.setAttribute("type", "checkbox")
      el.setAttribute("disabled", "")
      if (checked) el.setAttribute("checked", "")
    }
  }
  const escapedTitle = title.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
  return `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><title>${escapedTitle}</title><style>
  @page{size:${size} ${orientation};margin:${margin}mm}
  html{scrollbar-width:none}::-webkit-scrollbar{display:none}
  @font-face{font-family:NotoSC;src:url('${import.meta.env.BASE_URL}fonts/noto-sans-sc/Regular.otf')}@font-face{font-family:NotoSC;font-weight:700;src:url('${import.meta.env.BASE_URL}fonts/noto-sans-sc/Bold.otf')}
  *{box-sizing:border-box}body{color:#171717;background:white;margin:0;padding:24px;font:${font}px/1.55 NotoSC,"Microsoft YaHei",sans-serif;overflow-wrap:anywhere}
  h1,h2,h3,h4,h5,h6{line-height:1.4;break-after:avoid}h1{font-size:2em;border-bottom:2px solid #176b69;padding-bottom:.4em}h2{font-size:1.5em}a{color:#176b69}blockquote{margin:1em 0;padding:.4em 1em;border-left:3px solid #176b69;background:#f3f7f7}pre{padding:16px;background:#f2f4f6;white-space:pre-wrap;overflow-wrap:anywhere}code{font-family:Consolas,monospace;font-size:.9em}table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{border:1px solid #cbd5df;padding:8px;text-align:left}th{background:#f2f4f6}thead{display:table-header-group}tr,img{break-inside:avoid}img{max-width:100%;height:auto}hr{border:0;border-top:1px solid #cbd5df;margin:2em 0}p{orphans:3;widows:3}
  @media print{body{padding:0}pre{box-decoration-break:clone}a{color:inherit}}
  p{margin:0 0 .65em}h1{border:0;padding:0;font-size:1.65em}h2{font-size:1.25em}h3{font-size:1.1em}table{table-layout:auto}th,td{padding:5px 7px;border-color:#c9c9c9}th{background:#e8eef9}tbody tr:nth-child(even){background:#f8f8f8}a{color:inherit}
  </style></head><body>${doc.body.innerHTML}</body></html>`
}
