import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Copy, Download } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { css as beautifyCss } from "js-beautify"
import { downloadLocalFile } from "sunrise-utils"
import { copyToClipboard } from "@/lib/utils"
import { ToolPage } from "@/components/ToolPage"

export const Route = createFileRoute("/cssFormatter")({
  component: CssFormatter,
})

function CssFormatter() {
  const [input, setInput] = useState("")
  const [output, setOutput] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [compact, setCompact] = useState(false)

  const formatCss = (text: string = input) => {
    try {
      if (!text.trim()) {
        setOutput("")
        setError(null)
        return
      }
      const formatted = beautifyCss(text, {
        indent_size: compact ? 0 : 2,
        indent_char: " ",
        preserve_newlines: true,
        max_preserve_newlines: 2,
        end_with_newline: true,
        wrap_line_length: 0,
        newline_between_rules: !compact,
      })
      setOutput(formatted)
      setError(null)
    } catch {
      setError("CSS 格式无效，请检查输入")
      setOutput("")
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.endsWith(".css") && !file.name.endsWith(".scss")) {
      toast.error("请上传 .css 文件")
      return
    }
    try {
      const text = await file.text()
      setInput(text)
      formatCss(text)
    } catch {
      toast.error("文件读取失败")
    }
  }

  const downloadCss = () => {
    try {
      const blob = new Blob([output], { type: "text/css" })
      downloadLocalFile(blob, "formatted.css")
      toast.success("下载成功")
    } catch {
      toast.error("下载失败")
    }
  }

  return (
    <ToolPage
      title="CSS 格式化工具"
      description="美化 / 压缩 CSS，支持上传文件"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => formatCss()} size="sm">
            格式化
          </Button>
          <Button
            onClick={() => copyToClipboard(output)}
            size="sm"
            variant="outline"
            disabled={!output}
          >
            <Copy className="mr-1 h-4 w-4" />
            复制
          </Button>
          <Button
            onClick={downloadCss}
            size="sm"
            variant="outline"
            disabled={!output}
          >
            <Download className="mr-1 h-4 w-4" />
            下载
          </Button>
        </div>
      }
    >
      <div className="flex h-full min-h-0 flex-col gap-3 sm:gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="file"
              accept=".css"
              onChange={handleFileUpload}
              className="w-full max-w-xs text-sm"
            />
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={compact}
                onChange={(e) => setCompact(e.target.checked)}
                className="h-4 w-4"
              />
              压缩模式
            </label>
          </div>
          <p className="text-xs text-gray-500">支持 .css 文件，也可直接粘贴代码</p>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden md:grid-cols-2 md:gap-4">
          <div className="flex min-h-[220px] flex-col gap-2 overflow-hidden sm:min-h-0">
            <label className="flex-shrink-0 text-sm font-medium">输入 CSS</label>
            <Textarea
              placeholder="请输入需要格式化的 CSS..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="min-h-[200px] flex-1 resize-none overflow-auto font-mono text-xs sm:text-sm"
            />
          </div>
          <div className="flex min-h-[220px] flex-col gap-2 overflow-hidden sm:min-h-0">
            <label className="flex-shrink-0 text-sm font-medium">格式化结果</label>
            <Textarea
              value={output}
              readOnly
              placeholder="格式化后的 CSS 将显示在这里..."
              className="min-h-[200px] flex-1 resize-none overflow-auto bg-gray-50 font-mono text-xs sm:text-sm dark:bg-gray-900"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>
        )}
      </div>
    </ToolPage>
  )
}
