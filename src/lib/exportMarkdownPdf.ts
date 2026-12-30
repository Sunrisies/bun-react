import type { Content, ContentTable, TDocumentDefinitions } from "pdfmake/interfaces"

function tableWidths(table: HTMLTableElement, available: number) {
  const rows = Array.from(table.rows)
  const columns = Math.max(...rows.map((row) => row.cells.length))
  // Balance average and longest content rather than giving a short label a third of the page.
  const weights = Array.from({ length: columns }, (_, column) => {
    const lengths = rows.map((row) =>
      Array.from(row.cells[column]?.textContent || "").reduce(
        (n, c) => n + (c.charCodeAt(0) > 255 ? 1 : 0.55),
        0,
      ),
    )
    return Math.max(
      4,
      Math.sqrt(Math.max(...lengths)) * 0.5 +
        (lengths.reduce((a, b) => a + b, 0) / Math.max(rows.length, 1)) * 0.5,
    )
  })
  const total = weights.reduce((a, b) => a + b, 0)
  const usable = available - columns * 13 - 1
  const minimum = Math.min(48, usable / columns)
  const remaining = Math.max(0, usable - minimum * columns)
  return weights.map((weight) => minimum + (weight / total) * remaining)
}

/** Builds a text-based PDF locally, with embedded and subsetted Chinese fonts. */
export async function createMarkdownPdf(
  html: string,
  title: string,
  size: string,
  landscape: boolean,
  margin: number,
  font = 14,
): Promise<Blob> {
  const [{ default: pdfMake }, { default: htmlToPdfmake }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("html-to-pdfmake"),
  ])
  const doc = new DOMParser().parseFromString(html, "text/html")
  // HTML source formatting is not a document paragraph; otherwise every newline adds a blank line.
  for (const parent of [
    doc.body,
    ...Array.from(doc.querySelectorAll("ul,ol,table,thead,tbody,tr")),
  ]) {
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === 3 && !child.textContent?.trim()) child.remove()
    }
  }
  const pageWidth = landscape
    ? size === "Letter"
      ? 792
      : 841.89
    : size === "Letter"
      ? 612
      : 595.28
  const available = pageWidth - ((margin * 72) / 25.4) * 2
  for (const table of Array.from(doc.querySelectorAll("table"))) {
    table.setAttribute(
      "data-pdfmake",
      JSON.stringify({
        widths: tableWidths(table, available),
        headerRows: table.tHead ? table.tHead.rows.length : 0,
        keepWithHeaderRows: 1,
        dontBreakRows: false,
      }),
    )
  }
  // The converter parses inline styles, not the preview's stylesheet.
  for (const pre of Array.from(doc.querySelectorAll("pre")))
    pre.setAttribute("style", "white-space:pre-wrap;background-color:#f5f5f5;")
  for (const input of Array.from(doc.querySelectorAll("input")))
    input.replaceWith(doc.createTextNode(input.hasAttribute("checked") ? "[x] " : "[ ] "))
  for (const img of Array.from(doc.images)) {
    const src = img.getAttribute("src")
    if (!src) {
      img.replaceWith(doc.createTextNode(img.alt))
      continue
    }
    try {
      const response = await fetch(src, { signal: AbortSignal.timeout(15000), credentials: "omit" })
      if (!response.ok) throw new Error("image")
      const blob = await response.blob()
      const bitmap = await createImageBitmap(blob)
      const canvas = document.createElement("canvas")
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0)
      img.setAttribute("src", canvas.toDataURL("image/png"))
      img.setAttribute("data-pdfmake", JSON.stringify({ fit: [available, 400] }))
      bitmap.close()
    } catch {
      throw new Error(`图片加载失败：${img.alt || src}。请检查网址及跨域权限。`)
    }
  }
  const pt = font * 0.75
  const content = htmlToPdfmake(doc.body.innerHTML, {
    removeExtraBlanks: true,
    defaultStyles: {
      p: { margin: [0, 0, 0, 7] },
      h1: { fontSize: pt * 1.65, bold: true, margin: [0, 10, 0, 8] },
      h2: { fontSize: pt * 1.25, bold: true, margin: [0, 10, 0, 6] },
      h3: { fontSize: pt * 1.1, bold: true, margin: [0, 8, 0, 5] },
      h4: { fontSize: pt, bold: true, margin: [0, 7, 0, 4] },
      ul: { margin: [0, 0, 0, 6] },
      ol: { margin: [0, 0, 0, 6] },
      li: { margin: [0, 0, 0, 2] },
      strong: { bold: true },
      b: { bold: true },
      th: { bold: true, fillColor: "#e8eef9" },
      td: { margin: [0, 0, 0, 0] },
      a: { color: "#171717", decoration: "underline" },
      blockquote: { color: "#444444", margin: [12, 3, 0, 7] },
    },
  })
  const formatTables = (nodes: Content | Content[]) => {
    for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
      if (typeof node !== "object" || !node) continue
      if (Array.isArray(node)) {
        formatTables(node)
        continue
      }
      if ("table" in node) {
        const table = node as ContentTable
        table.layout = {
          hLineWidth: () => 0.5,
          vLineWidth: () => 0.5,
          hLineColor: () => "#c9c9c9",
          vLineColor: () => "#c9c9c9",
          paddingLeft: () => 6,
          paddingRight: () => 6,
          paddingTop: () => 4,
          paddingBottom: () => 4,
          fillColor: (row) => (row === 0 ? "#e8eef9" : row % 2 === 0 ? "#f8f8f8" : "#ffffff"),
        }
        table.margin = [0, 3, 0, 8]
      }
      if ("stack" in node && node.stack) formatTables(node.stack)
    }
  }
  formatTables(content)
  const base = new URL(`${import.meta.env.BASE_URL}fonts/noto-sans-sc/`, window.location.href)
  const normal = new URL("Regular.otf", base).href
  const bold = new URL("Bold.otf", base).href
  const definition: TDocumentDefinitions = {
    info: { title: title || "Markdown文档" },
    pageSize: size === "Letter" ? "LETTER" : "A4",
    pageOrientation: landscape ? "landscape" : "portrait",
    pageMargins: (margin * 72) / 25.4,
    defaultStyle: { font: "NotoSC", fontSize: pt, lineHeight: 1.35, color: "#171717" },
    content,
    pageBreakBefore: (node, following) =>
      Boolean(
        node.style &&
        (Array.isArray(node.style) ? node.style : [node.style]).some(
          (style) => typeof style === "string" && /^html-h[1-6]$/.test(style),
        ) &&
        following.length === 0,
      ),
  }
  // Fetch explicitly so a font/network failure rejects instead of leaving the export spinner running.
  const vfs: Record<string, string> = {}
  for (const url of [normal, bold]) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
    if (!response.ok) throw new Error("中文字体加载失败，请刷新页面重试")
    const bytes = new Uint8Array(await response.arrayBuffer())
    let binary = ""
    for (let start = 0; start < bytes.length; start += 8192)
      binary += String.fromCharCode(...bytes.subarray(start, start + 8192))
    vfs[url] = btoa(binary)
  }
  return new Promise((resolve, reject) => {
    try {
      pdfMake
        .createPdf(
          definition,
          undefined,
          { NotoSC: { normal, bold, italics: normal, bolditalics: bold } },
          vfs,
        )
        .getBlob(resolve)
    } catch (error) {
      reject(error)
    }
  })
}

export async function exportMarkdownPdf(
  html: string,
  title: string,
  size: string,
  landscape: boolean,
  margin: number,
  font = 14,
) {
  const blob = await createMarkdownPdf(html, title, size, landscape, margin, font)
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${(title.trim() || "Markdown文档").replace(/[\\/:*?"<>|]/g, "_")}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60000)
}
