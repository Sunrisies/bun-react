import { createFileRoute } from "@tanstack/react-router"

import { useState, useCallback, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Upload, Download } from "lucide-react"

import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { useDropzone } from "react-dropzone"
import { BackButton } from "@/components/BackButton"

export const Route = createFileRoute("/imageCompressor")({
  component: ImageCompressor,
})

type OutFormat = "image/jpeg" | "image/png" | "image/webp"

const FORMAT_OPTIONS: { value: OutFormat; label: string; ext: string }[] = [
  { value: "image/jpeg", label: "JPEG", ext: "jpg" },
  { value: "image/png", label: "PNG", ext: "png" },
  { value: "image/webp", label: "WebP", ext: "webp" },
]

function ImageCompressor() {
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>("")
  const [compressedUrl, setCompressedUrl] = useState<string>("")
  const [isCompressing, setIsCompressing] = useState(false)
  // 用 1–100 整数表示质量，避免浮点往返导致显示卡在 80%
  const [qualityPercent, setQualityPercent] = useState(80)
  const [maxWidth, setMaxWidth] = useState(1920)
  const [format, setFormat] = useState<OutFormat>("image/jpeg")
  const [originalSize, setOriginalSize] = useState<string>("")
  const [compressedSize, setCompressedSize] = useState<string>("")
  const hadResultRef = useRef(false)

  // 避免 React 卸载 img 时与浏览器换 src 冲突，以及泄漏 blob URL
  const previewUrlRef = useRef("")
  const compressedUrlRef = useRef("")
  const compressSeqRef = useRef(0)

  useEffect(() => {
    const preview = previewUrlRef.current
    const compressed = compressedUrlRef.current
    return () => {
      if (preview) URL.revokeObjectURL(preview)
      if (compressed) URL.revokeObjectURL(compressed)
    }
  }, [])

  const replaceUrl = useCallback((kind: "preview" | "compressed", next: string) => {
    const ref = kind === "preview" ? previewUrlRef : compressedUrlRef
    const prev = ref.current
    ref.current = next
    if (kind === "preview") setPreviewUrl(next)
    else setCompressedUrl(next)
    // 延迟 revoke，确保 <img> 已切换到新 URL，避免预览残留旧图
    if (prev && prev !== next) {
      window.setTimeout(() => URL.revokeObjectURL(prev), 1000)
    }
  }, [])

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0]
      if (!file) return
      setImageFile(file)
      setOriginalSize(formatFileSize(file.size))
      hadResultRef.current = false
      replaceUrl("preview", URL.createObjectURL(file))
      replaceUrl("compressed", "")
      setCompressedSize("")
    },
    [replaceUrl],
  )

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".webp"],
    },
    maxFiles: 1,
  })

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const parseFileSize = (sizeStr: string): number => {
    try {
      const [value, unit] = sizeStr.split(" ")
      const numValue = parseFloat(value)
      if (isNaN(numValue)) return 0

      const units = {
        BYTES: 1,
        KB: 1024,
        MB: 1024 * 1024,
        GB: 1024 * 1024 * 1024,
      }

      const multiplier = units[unit.toUpperCase() as keyof typeof units] || 1
      return numValue * multiplier
    } catch (error) {
      console.error("解析文件大小失败:", error)
      return 0
    }
  }

  const loadImage = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error("图片加载失败"))
      image.src = url
    })

  const compressImage = async () => {
    if (!imageFile || !previewUrl) return

    const seq = ++compressSeqRef.current
    setIsCompressing(true)
    try {
      const image = await loadImage(previewUrl)
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error("无法创建画布")

      let width = image.naturalWidth || image.width
      let height = image.naturalHeight || image.height

      if (width > maxWidth) {
        const ratio = maxWidth / width
        width = maxWidth
        height = Math.round(height * ratio)
      }

      canvas.width = Math.max(1, width)
      canvas.height = Math.max(1, height)
      // 白底，避免 PNG 透明转 JPEG 变黑
      ctx.fillStyle = "#fff"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

      const quality = format === "image/png" ? undefined : qualityPercent / 100

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("压缩失败，浏览器不支持该格式"))),
          format,
          quality,
        )
      })

      // 过期任务直接丢弃，避免快速拖动时旧结果覆盖新结果
      if (seq !== compressSeqRef.current) return

      replaceUrl("compressed", URL.createObjectURL(blob))
      setCompressedSize(formatFileSize(blob.size))
      hadResultRef.current = true
      toast.success(`已压缩为 ${format.replace("image/", "").toUpperCase()}`)
    } catch (error) {
      if (seq === compressSeqRef.current) {
        toast.error("压缩失败：" + (error as Error).message)
      }
    } finally {
      if (seq === compressSeqRef.current) setIsCompressing(false)
    }
  }

  // 参数变化后自动重压（已有结果时），让质量滑杆即时生效
  useEffect(() => {
    if (!hadResultRef.current || !imageFile || !previewUrl) return
    const timer = window.setTimeout(() => {
      void compressImage()
    }, 250)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qualityPercent, maxWidth, format])

  const downloadCompressedImage = () => {
    if (!compressedUrl || !imageFile) return

    const timestamp = Date.now()
    const originalName = imageFile.name
    const ext = FORMAT_OPTIONS.find((f) => f.value === format)?.ext ?? "jpg"
    const nameWithoutExtension = originalName.split(".").slice(0, -1).join(".")

    const link = document.createElement("a")
    link.href = compressedUrl
    link.download = `${nameWithoutExtension}_${timestamp}.${ext}`
    link.click()
  }

  return (
    <div className="min-h-[calc(100dvh-4.2rem)] overflow-hidden p-2 sm:p-4 md:p-6 lg:h-[calc(100vh-4.2rem)]">
      <Card className="mx-auto flex h-full w-full max-w-[90%] flex-col dark:border-gray-700 dark:bg-gray-800">
        <CardHeader className="flex-shrink-0 border-b dark:border-gray-700">
          <div className="flex items-center justify-between">
            <CardTitle>图片压缩工具</CardTitle>
            <BackButton />
          </div>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-y-auto p-6">
          <div className="flex flex-col gap-6 lg:flex-row">
            {/* 左侧控制面板 */}
            <div className="space-y-6 lg:w-1/3">
              <div
                {...getRootProps()}
                className="cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-all hover:border-blue-300"
              >
                <input {...getInputProps()} />
                <Upload className="mx-auto mb-3 h-10 w-10 text-blue-500" />
                <p className="mb-1 text-lg font-medium text-gray-700">拖放图片文件至此或点击选择</p>
                <p className="text-sm text-gray-500">支持 PNG、JPG、WEBP 格式</p>
              </div>

              {imageFile && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>压缩质量（{qualityPercent}%）</Label>
                    {/* 原生 range：受控更新可靠，滑动即改 qualityPercent */}
                    <input
                      type="range"
                      min={1}
                      max={100}
                      step={1}
                      value={qualityPercent}
                      onChange={(e) => setQualityPercent(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>最大宽度（{maxWidth}px）</Label>
                    <input
                      type="range"
                      min={100}
                      max={3840}
                      step={100}
                      value={maxWidth}
                      onChange={(e) => setMaxWidth(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>输出格式</Label>
                    {/* 原生 select：避免 Radix Select 在切换时触发 DOM removeChild 竞态 */}
                    <select
                      className="border-input bg-background flex h-10 w-full items-center justify-between rounded-md border px-3 py-2 text-sm"
                      value={format}
                      onChange={(e) => setFormat(e.target.value as OutFormat)}
                    >
                      {FORMAT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {format === "image/png" && (
                      <p className="text-xs text-amber-600">
                        PNG 为无损格式，「压缩质量」不影响体积，仅缩放宽度会减小文件
                      </p>
                    )}
                  </div>

                  <Button className="w-full" onClick={compressImage} disabled={isCompressing}>
                    {isCompressing ? <span className="animate-pulse">压缩中...</span> : "开始压缩"}
                  </Button>

                  <Button
                    onClick={downloadCompressedImage}
                    disabled={!compressedUrl}
                    className="w-full"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    下载压缩后的图片
                  </Button>
                </div>
              )}
            </div>

            {/* 右侧预览区域 */}
            <div className="space-y-6 lg:w-2/3">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* 原始图片 */}
                <div className="rounded-lg border p-4">
                  <p className="mb-2 text-sm font-medium">原始图片</p>
                  <div className="max-h-[400px] overflow-auto">
                    {previewUrl ? (
                      <img src={previewUrl} alt="预览" className="h-auto w-full rounded" />
                    ) : (
                      <div className="flex h-[300px] items-center justify-center text-gray-400">
                        暂无图片
                      </div>
                    )}
                  </div>
                  {originalSize && (
                    <p className="mt-2 text-sm text-gray-500">大小：{originalSize}</p>
                  )}
                </div>

                {/* 压缩后图片 */}
                <div className="rounded-lg border p-4">
                  <p className="mb-2 text-sm font-medium">压缩后</p>
                  <div className="max-h-[400px] overflow-auto">
                    {compressedUrl ? (
                      <img
                        key={compressedUrl}
                        src={compressedUrl}
                        alt="压缩后"
                        className="h-auto w-full rounded"
                      />
                    ) : (
                      <div className="flex h-[300px] items-center justify-center text-gray-400">
                        等待压缩
                      </div>
                    )}
                  </div>
                  {compressedSize && (
                    <p className="mt-2 text-sm text-gray-500">大小：{compressedSize}</p>
                  )}
                </div>
              </div>

              {/* 压缩信息 */}
              {originalSize && compressedSize && (
                <div className="flex items-center justify-center gap-8 rounded-lg bg-blue-50 p-4">
                  <div className="text-center">
                    <p className="text-sm font-medium text-blue-600">压缩比例</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {(() => {
                        const originalBytes = parseFileSize(originalSize)
                        const compressedBytes = parseFileSize(compressedSize)
                        if (originalBytes === 0) return "0%"
                        return Math.round((1 - compressedBytes / originalBytes) * 100) + "%"
                      })()}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-blue-600">节省空间</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {(() => {
                        const originalBytes = parseFileSize(originalSize)
                        const compressedBytes = parseFileSize(compressedSize)
                        return formatFileSize(Math.max(0, originalBytes - compressedBytes))
                      })()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
