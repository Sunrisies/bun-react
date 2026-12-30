import { createFileRoute } from "@tanstack/react-router"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Copy, Upload, Image, Download } from "lucide-react"

import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useDropzone } from "react-dropzone"
import { BackButton } from "@/components/BackButton"

export const Route = createFileRoute("/base64Converter")({
  component: RouteComponent,
})

function RouteComponent() {
  const [base64String, setBase64String] = useState("")
  const [previewUrl, setPreviewUrl] = useState("")
  const [isConverting, setIsConverting] = useState(false)

  // 图片转Base64
  const { getRootProps: getImageRootProps, getInputProps: getImageInputProps } = useDropzone({
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".gif"] },
    maxFiles: 1,
    onDrop: async (acceptedFiles) => {
      const file = acceptedFiles[0]
      if (file) {
        setIsConverting(true)
        const reader = new FileReader()
        reader.onload = () => {
          setBase64String(reader.result as string)
          setIsConverting(false)
        }
        reader.readAsDataURL(file)
      }
    },
  })

  // Base64转图片
  const handleBase64ToImage = () => {
    try {
      if (!base64String.startsWith("data:image")) {
        throw new Error("请输入有效的图片Base64字符串")
      }
      setPreviewUrl(base64String)
      toast.success("转换成功")
    } catch (error) {
      toast.error("转换失败: " + (error as Error).message)
    }
  }

  // 下载图片
  const downloadImage = () => {
    const link = document.createElement("a")
    link.href = previewUrl
    link.download = `image_${Date.now()}.${previewUrl.split("/")[1].split(";")[0]}`
    link.click()
  }

  return (
    <div className="min-h-[calc(100dvh-4.2rem)] overflow-hidden p-2 sm:p-4 md:p-6 lg:h-[calc(100vh-4.2rem)]">
      <Card className="mx-auto flex h-full w-full max-w-screen-xl flex-col rounded-2xl shadow-xl dark:border-gray-700 dark:bg-gray-800">
        <CardHeader className="flex-shrink-0 border-b dark:border-gray-700">
          <div className="flex items-center justify-between">
            <CardTitle className="text-3xl font-bold text-gray-800 dark:text-gray-100">
              Base64与图片互转工具
            </CardTitle>
            <BackButton />
          </div>
        </CardHeader>

        <CardContent className="grid min-h-0 flex-1 gap-8 overflow-y-auto p-8 md:grid-cols-2">
          {/* 图片转Base64 */}
          <div className="space-y-6">
            <div
              {...getImageRootProps()}
              className="cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all hover:border-blue-300 dark:border-gray-600 dark:hover:border-blue-500"
            >
              <input {...getImageInputProps()} />
              <Upload className="mx-auto mb-4 h-12 w-12 text-blue-500 dark:text-blue-400" />
              <p className="mb-2 text-xl font-medium text-gray-700 dark:text-gray-300">
                拖放图片文件至此或点击选择
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">支持 PNG、JPG、GIF 格式</p>
            </div>

            {base64String && (
              <div className="space-y-4">
                <div className="relative">
                  <textarea
                    value={base64String}
                    readOnly
                    className="h-32 w-full rounded-lg border bg-gray-50 p-3 font-mono text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                  />
                  <Button
                    variant="ghost"
                    className="absolute top-2 right-2 p-2"
                    onClick={() => {
                      navigator.clipboard.writeText(base64String)
                      toast.success("已复制到剪贴板")
                    }}
                  >
                    <Copy className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                  </Button>
                </div>
                <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                  已生成Base64字符串，点击上方图标复制
                </p>
              </div>
            )}
          </div>

          {/* Base64转图片 */}
          <div className="space-y-6">
            <div className="space-y-4">
              <textarea
                placeholder="在此粘贴Base64字符串..."
                className="h-32 w-full rounded-lg border bg-gray-50 p-3 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                value={base64String}
                onChange={(e) => setBase64String(e.target.value)}
              />
              <Button
                className="w-full bg-blue-500 py-6 text-base hover:bg-blue-600"
                onClick={handleBase64ToImage}
                disabled={isConverting}
              >
                {isConverting ? (
                  <span className="animate-pulse">转换中...</span>
                ) : (
                  <>
                    <Image className="mr-2 h-5 w-5" />
                    Base64转图片
                  </>
                )}
              </Button>
            </div>

            {previewUrl && (
              <div className="rounded-2xl border border-gray-200 p-4 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                <div className="max-h-96 overflow-y-auto rounded-lg">
                  <img
                    src={previewUrl}
                    alt="Base64预览"
                    className="h-auto w-full rounded-lg object-contain"
                  />
                </div>
                <Button
                  className="mt-4 w-full bg-green-500 py-4 hover:bg-green-600"
                  onClick={downloadImage}
                >
                  <Download className="mr-2 h-5 w-5" />
                  下载图片
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
