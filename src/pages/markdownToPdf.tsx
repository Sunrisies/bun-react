import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useRef, useState, useSyncExternalStore } from "react"
import { Popover } from "radix-ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { BackButton } from "@/components/BackButton"
import { markdownDocument } from "@/lib/markdownPdf"
import { exportMarkdownPdf } from "@/lib/exportMarkdownPdf"
import { toast } from "sonner"

export const Route = createFileRoute("/markdownToPdf")({ component: MarkdownToPdf })
const mobileQuery = "(max-width: 639px)"
const subscribeViewport = (onChange: () => void) => {
  const query = window.matchMedia(mobileQuery)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
function MarkdownToPdf() {
  const mobile = useSyncExternalStore(
    subscribeViewport,
    () => window.matchMedia(mobileQuery).matches,
    () => false,
  )
  const [input, setInput] = useState("")
  const [fileName, setFileName] = useState("")
  const [importing, setImporting] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState("Markdown文档")
  const [size, setSize] = useState("A4")
  const [orientation, setOrientation] = useState("portrait")
  const [margin, setMargin] = useState(15)
  const [font, setFont] = useState(14)
  const [exporting, setExporting] = useState(false)
  const importFile = async (file?: File) => {
    if (!file || importing || exporting) return
    if (!/\.(md|markdown)$/i.test(file.name)) {
      toast.error("请选择 .md 或 .markdown 文件")
      return
    }
    setImporting(true)
    try {
      const content = await file.text()
      if (!content.trim()) {
        toast.error("文件内容为空，请选择其他文件")
        return
      }
      setInput(content)
      setTitle(file.name.replace(/\.(md|markdown)$/i, ""))
      setFileName(file.name)
    } catch {
      toast.error("文件读取失败，请重新选择")
    } finally {
      setImporting(false)
    }
  }
  const exportPdf = async () => {
    if (exporting || importing || !input.trim()) return
    setExporting(true)
    try {
      await exportMarkdownPdf(html, title, size, orientation === "landscape", margin, font)
      toast.success("PDF 已导出")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PDF 导出失败，请重试")
    } finally {
      setExporting(false)
    }
  }
  const html = useMemo(
    () => markdownDocument(input, title, size, orientation, margin, font),
    [input, title, size, orientation, margin, font],
  )
  const control = "h-11 sm:h-9 w-full rounded-md border bg-background px-2 text-sm min-w-0"
  const settingsFields = (
    <fieldset
      disabled={exporting || importing}
      className="grid grid-cols-2 gap-4 disabled:opacity-60"
    >
      <label className="col-span-2 grid gap-2 text-sm">
        文件名
        <input className={control} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="grid gap-2 text-sm">
        纸张
        <select className={control} value={size} onChange={(e) => setSize(e.target.value)}>
          <option>A4</option>
          <option>Letter</option>
        </select>
      </label>
      <label className="grid gap-2 text-sm">
        方向
        <select
          className={control}
          value={orientation}
          onChange={(e) => setOrientation(e.target.value)}
        >
          <option value="portrait">纵向</option>
          <option value="landscape">横向</option>
        </select>
      </label>
      <label className="grid gap-2 text-sm">
        页边距
        <select
          className={control}
          value={margin}
          onChange={(e) => setMargin(Number(e.target.value))}
        >
          {[10, 15, 18, 25].map((n) => (
            <option key={n} value={n}>
              {n} mm
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 text-sm">
        字号
        <select className={control} value={font} onChange={(e) => setFont(Number(e.target.value))}>
          {[12, 14, 16, 18, 20].map((n) => (
            <option key={n} value={n}>
              {n} px
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  )
  return (
    <main className="mx-auto flex w-full flex-col gap-2 p-2 lg:h-[calc(100dvh-4.5rem)] lg:min-h-0 lg:overflow-hidden">
      <header className="bg-card flex shrink-0 flex-wrap items-center gap-3 rounded-lg border px-3 py-2">
        <h1 className="text-base font-bold whitespace-nowrap">Markdown 转 PDF</h1>
        <span
          className="text-muted-foreground min-w-0 flex-1 truncate text-sm"
          title={fileName}
          aria-live="polite"
        >
          {fileName || "导入文档后即可预览和导出"}
        </span>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {mobile ? (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">导出设置</Button>
              </DialogTrigger>
              <DialogContent className="top-auto bottom-0 left-0 max-h-[85dvh] max-w-full translate-x-0 translate-y-0 overflow-y-auto rounded-b-none pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                <DialogHeader>
                  <DialogTitle>导出设置</DialogTitle>
                  <DialogDescription>调整后自动生效，关闭即可继续导出。</DialogDescription>
                </DialogHeader>
                {settingsFields}
              </DialogContent>
            </Dialog>
          ) : (
            <Popover.Root>
              <Popover.Trigger asChild>
                <Button variant="outline">导出设置</Button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="end"
                  sideOffset={8}
                  collisionPadding={12}
                  className="bg-popover text-popover-foreground z-50 w-80 max-w-[calc(100vw-24px)] space-y-4 rounded-xl border p-4 shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold">导出设置</h2>
                    <Popover.Close
                      aria-label="关闭导出设置"
                      className="hover:bg-muted rounded px-2 py-1 text-sm"
                    >
                      关闭
                    </Popover.Close>
                  </div>
                  {settingsFields}
                  <Popover.Arrow className="fill-popover" />
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          )}
          <Button
            variant="outline"
            disabled={importing || exporting}
            onClick={() => fileInput.current?.click()}
          >
            {importing ? "读取中…" : fileName ? "更换文件" : "导入 Markdown"}
          </Button>
          <Button disabled={!input.trim() || exporting || importing} onClick={exportPdf}>
            {exporting ? "正在生成…" : "导出 PDF"}
          </Button>
          <BackButton />
        </div>
        <input
          ref={fileInput}
          aria-label="导入 Markdown 文件"
          type="file"
          accept=".md,.markdown"
          className="hidden"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0]
            e.currentTarget.value = ""
            void importFile(file)
          }}
        />
      </header>
      <section
        aria-label="文档预览"
        className="bg-card flex min-w-0 flex-col overflow-hidden rounded-lg border lg:min-h-0 lg:flex-1"
      >
        {fileName ? (
          <>
            <div className="text-muted-foreground flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-xs">
              <span>文档预览 · {input.length.toLocaleString()} 字符</span>
              <span>文字型 PDF · 支持复制与搜索 · 自动分页</span>
            </div>
            <iframe
              title="PDF 文档预览"
              sandbox="allow-same-origin"
              srcDoc={html}
              className="h-[65vh] min-h-[360px] w-full bg-white lg:h-full lg:min-h-0 lg:flex-1"
            />
          </>
        ) : (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 text-center lg:min-h-0 lg:flex-1">
            <div className="bg-muted text-muted-foreground rounded-2xl border px-5 py-4 font-mono text-2xl">
              .md → PDF
            </div>
            <h2 className="text-lg font-semibold">选择 Markdown 文档</h2>
            <p className="text-muted-foreground max-w-md text-sm">
              支持 .md 和 .markdown。导入后检查预览，点击导出即可下载 PDF。
            </p>
            <Button disabled={importing} onClick={() => fileInput.current?.click()}>
              {importing ? "读取中…" : "选择文件"}
            </Button>
          </div>
        )}
      </section>
    </main>
  )
}
