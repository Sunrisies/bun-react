// Exercise the production exporter with a DOM and local fonts, without a browser download.
const fs = require("node:fs")
const path = require("node:path")
const Module = require("node:module")
const ts = require("typescript")
const { JSDOM } = require("jsdom")
const root = path.resolve(__dirname, "..")
const dom = new JSDOM("", { url: "http://localhost/" })
global.window = dom.window
global.DOMParser = dom.window.DOMParser
const fetchOriginal = global.fetch
global.fetch = async (url, options) => {
  if (String(url).startsWith("http://localhost/fonts/")) {
    return new Response(fs.readFileSync(path.join(root, "public", new URL(url).pathname)))
  }
  return fetchOriginal(url, options)
}
function load(relative) {
  const filename = path.join(root, relative)
  const input = fs.readFileSync(filename, "utf8").replaceAll("import.meta.env.BASE_URL", "'/'")
  const compiled = ts.transpileModule(input, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText
  const mod = new Module(filename, module)
  mod.filename = filename
  mod.paths = Module._nodeModulePaths(path.dirname(filename))
  mod._compile(compiled, filename)
  return mod.exports
}
async function main() {
  const source = process.argv[2]
  const markdown = source
    ? fs.readFileSync(source, "utf8")
    : "# 中文排版验证\n\n**加粗文字**、链接 [示例](https://example.com) 与英文 Mixed text。\n\n| 项目 | 详细说明 |\n| --- | --- |\n| 短标签 | 较长的中文说明用于检查表格宽度与自动换行。 |\n\n" +
      '## 连续章节\n\n这是用于验证多页中文文档的正文。\n\n- 第一项\n- 第二项\n\n```ts\nconst message = "你好"\n```\n\n'.repeat(
        20,
      )
  const { markdownDocument } = load("src/lib/markdownPdf.ts")
  const { createMarkdownPdf } = load("src/lib/exportMarkdownPdf.ts")
  const html = markdownDocument(markdown, "文字排版验证", "A4", "portrait", 15, 14)
  const blob = await createMarkdownPdf(html, "文字排版验证", "A4", false, 15, 14)
  const output = path.join(root, "tmp/pdfs/markdown-text-export.pdf")
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output, Buffer.from(await blob.arrayBuffer()))
  console.log(JSON.stringify({ output, bytes: blob.size }))
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
