import { createLazyFileRoute, useNavigate } from "@tanstack/react-router"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Copy, Download } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { copyToClipboard } from "@/lib/utils"
import { downloadLocalFile } from "sunrise-utils"
export const Route = createLazyFileRoute("/scssConverter")({
  component: ScssConverter,
})

function ScssConverter() {
  const navigate = useNavigate()
  const [input, setInput] = useState("")
  const [output, setOutput] = useState("")
  const [error, setError] = useState<string | null>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith(".scss")) {
      toast.error("请上传.scss文件")
      return
    }

    try {
      const text = await file.text()
      setInput(text)
      convertScss(text)
    } catch (err) {
      console.error("文件读取失败", err)
      toast.error("文件读取失败")
    }
  }

  // 添加压缩选项
  const [compress, setCompress] = useState(false)

  // 官方 sass：完整语法；体积大，按需动态加载
  const convertScss = async (source: string = input) => {
    try {
      if (!source.trim()) {
        setOutput("")
        setError(null)
        return
      }

      const { compileStringAsync } = await import("sass")
      const result = await compileStringAsync(source, {
        style: compress ? "compressed" : "expanded",
      })
      setOutput(result.css)
      setError(null)
    } catch (err) {
      console.error("SCSS 转 CSS 失败", err)
      setError(err instanceof Error ? err.message : "SCSS 格式无效，请检查输入")
      setOutput("")
    }
  }

  const downloadCss = () => {
    try {
      const blob = new Blob([output], { type: "text/css" })
      downloadLocalFile(blob, "converted.css")
    } catch (err) {
      console.error("下载失败", err)
      toast.error("下载失败")
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-64px)] lg:h-[calc(100vh-64px)]">
      <Card className="m-auto flex h-[96%] w-full max-w-[96%] flex-col p-2 dark:border-gray-700 dark:bg-gray-800">
        <CardHeader className="border-b dark:border-gray-700">
          <div className="flex items-center justify-between">
            <CardTitle className="dark:text-gray-100">SCSS 转 CSS 工具</CardTitle>
            <Button
              onClick={() => navigate({ to: "/" })}
              variant="ghost"
              className="dark:hover:bg-gray-700"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回首页
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col overflow-hidden">
          <div className="flex h-full flex-col space-y-6 overflow-hidden">
            {/* 文件上传和操作按钮 - 固定在顶部 */}
            <div className="flex flex-shrink-0 items-center justify-between">
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept=".scss"
                  onChange={handleFileUpload}
                  className="max-w-xs"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="compress"
                    checked={compress}
                    onChange={(e) => setCompress(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <label htmlFor="compress" className="w-20 text-sm">
                    压缩输出
                  </label>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => convertScss()} size="sm">
                  转换
                </Button>
                <Button
                  onClick={() => copyToClipboard(output)}
                  size="sm"
                  variant="outline"
                  disabled={!output}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  复制
                </Button>
                <Button onClick={downloadCss} size="sm" variant="outline" disabled={!output}>
                  <Download className="mr-2 h-4 w-4" />
                  下载
                </Button>
              </div>
            </div>

            {/* 文件拖放提示 - 固定在顶部 */}
            <div className="flex-shrink-0 rounded-lg border-2 border-dashed p-4 text-center text-gray-500">
              <p>支持将.scss文件拖放到输入框中</p>
            </div>

            {/* 编辑区域 - 可滚动 */}
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden md:grid-cols-2">
              {/* 左侧输入 */}
              <div className="flex flex-col space-y-2 overflow-hidden">
                <label className="flex-shrink-0 text-sm font-medium">输入 SCSS</label>
                <Textarea
                  placeholder="请输入需要转换的 SCSS..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="flex-1 resize-none overflow-auto"
                />
              </div>

              {/* 右侧输出 */}
              <div className="flex flex-col space-y-2 overflow-hidden">
                <label className="flex-shrink-0 text-sm font-medium">转换结果</label>
                <Textarea
                  value={output}
                  readOnly
                  className="flex-1 resize-none overflow-auto bg-gray-50"
                  placeholder="转换后的 CSS 将显示在这里..."
                />
              </div>
            </div>

            {/* 错误提示和提示信息 - 固定在底部 */}
            <div className="flex-shrink-0">
              {error && (
                <div className="mb-4 rounded-lg bg-red-50 p-4">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}
              <div className="rounded-lg bg-blue-50 p-4">
                <p className="text-sm text-blue-600">
                  提示：使用官方 Sass 将 SCSS 转为
                  CSS，支持完整语法，可压缩输出、复制或下载。首次转换会按需加载编译器。
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
