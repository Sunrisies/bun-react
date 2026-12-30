// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { markdownDocument } from "./markdownPdf"

describe("markdownDocument", () => {
  it("保留标题、段落与表格，并转义标题", () => {
    const html = markdownDocument(
      "# 标题\n\n正文 **加粗**\n\n| A | B |\n| --- | --- |\n| 1 | 2 |",
      'A & "B"',
      "A4",
      "portrait",
      20,
      14,
    )
    expect(html).toContain("<title>A &#38; &#34;B&#34;</title>")
    expect(html).toContain("<h1>标题</h1>")
    expect(html).toContain("<strong>加粗</strong>")
    expect(html).toContain("<table>")
    expect(html).toContain("@page{size:A4 portrait;margin:20mm}")
  })

  it("丢弃脚本与危险属性，保留安全链接与图片", () => {
    const html = markdownDocument(
      "<script>alert(1)</script>\n\n[安全](https://example.com) [危险](javascript:alert(1))\n\n![图](https://example.com/a.png)",
      "test",
      "A4",
      "portrait",
      10,
      12,
    )
    expect(html).not.toContain("<script")
    expect(html).not.toContain("javascript:")
    expect(html).toContain('href="https://example.com"')
    expect(html).toContain('src="https://example.com/a.png"')
    expect(html).not.toContain("onclick")
  })
})
