import { useEffect, useRef, useState } from "react"
import { useDropzone } from "react-dropzone"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { copyToClipboard } from "@/lib/utils"

export function QrImageReader() {
  const [preview, setPreview] = useState("")
  const [name, setName] = useState("")
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const request = useRef(0)
  useEffect(
    () => () => {
      request.current += 1
    },
    [],
  )
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  const recognize = async (file: File) => {
    const current = ++request.current
    const url = URL.createObjectURL(file)
    setPreview(url)
    setName(file.name)
    setResult(null)
    setError("")
    setBusy(true)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const scale = Math.min(1, 4096 / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext("2d", { willReadFrequently: true })
      if (!context) throw new Error("无法读取图片，请使用其他浏览器重试")
      context.fillStyle = "#ffffff"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
      const { default: jsQR } = await import("jsqr")
      const code = jsQR(pixels.data, pixels.width, pixels.height, {
        inversionAttempts: "attemptBoth",
      })
      if (request.current !== current) return
      if (code) setResult(code.data)
      else setError("未找到二维码。请使用清晰、完整的二维码图片，或裁剪掉周围多余内容后重试。")
    } catch (cause) {
      if (request.current === current)
        setError(
          cause instanceof Error && cause.message.includes("浏览器")
            ? cause.message
            : "图片读取失败，请选择有效的 PNG、JPG、WebP、BMP 或 GIF 图片。",
        )
    } finally {
      if (request.current === current) setBusy(false)
    }
  }
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    multiple: false,
    maxSize: 20 * 1024 * 1024,
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
      "image/bmp": [".bmp"],
      "image/gif": [".gif"],
    },
    onDropAccepted: (files) => {
      if (files[0]) void recognize(files[0])
    },
    onDropRejected: () => {
      request.current += 1
      setBusy(false)
      setResult(null)
      setError("请选择一张不超过 20 MB 的 PNG、JPG、WebP、BMP 或 GIF 图片。")
    },
  })
  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <p className="text-muted-foreground shrink-0 text-sm">
        选择或拖入二维码图片，自动识别文字和网址。图片仅在本地处理。
      </p>
      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-2">
        <section aria-label="二维码图片" className="flex min-w-0 flex-col gap-3 lg:min-h-0">
          <div
            {...getRootProps()}
            className={`focus-visible:ring-ring cursor-pointer rounded-xl border-2 border-dashed p-6 text-center outline-none focus-visible:ring-2 ${isDragActive ? "border-primary bg-muted" : "border-border hover:bg-muted/50"}`}
          >
            <input {...getInputProps({ "aria-label": "选择二维码图片" })} />
            <p className="font-medium">
              {isDragActive ? "松开图片开始识别" : "点击选择图片，或拖入二维码图片"}
            </p>
            <p className="text-muted-foreground mt-2 text-xs">
              PNG / JPG / WebP / BMP / GIF · 最大 20 MB
            </p>
          </div>
          {preview ? (
            <div className="flex flex-col gap-2 lg:min-h-0 lg:flex-1">
              <p className="text-muted-foreground shrink-0 truncate text-sm" title={name}>
                {name}
              </p>
              <div className="flex min-h-32 items-center justify-center overflow-hidden rounded-lg border bg-white p-3 lg:min-h-0 lg:flex-1">
                <img
                  src={preview}
                  alt="待识别的二维码图片"
                  className="max-h-64 max-w-full object-contain lg:h-full lg:max-h-full"
                />
              </div>
              <Button variant="outline" className="min-h-11 w-full shrink-0" onClick={open}>
                更换图片
              </Button>
            </div>
          ) : (
            <div className="bg-muted/20 text-muted-foreground hidden flex-1 items-center justify-center rounded-lg border text-sm lg:flex">
              图片预览区域
            </div>
          )}
        </section>
        <section
          aria-label="二维码识别结果"
          aria-live="polite"
          aria-busy={busy}
          className="flex min-w-0 flex-col gap-3 rounded-xl border p-3 sm:p-4 lg:min-h-0"
        >
          <label htmlFor="qr-read-result" className="shrink-0 text-sm font-medium">
            识别结果
          </label>
          {busy && <p className="py-3 text-sm">正在识别二维码…</p>}
          {error && (
            <p
              role="alert"
              className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm"
            >
              {error}
            </p>
          )}
          <Textarea
            id="qr-read-result"
            value={!busy ? (result ?? "") : ""}
            placeholder={busy ? "正在识别，请稍候…" : "识别到的文字或网址将显示在这里"}
            readOnly
            className="min-h-40 [scrollbar-width:none] font-mono break-all lg:min-h-0 lg:flex-1 lg:resize-none [&::-webkit-scrollbar]:hidden"
          />
          <p className="text-muted-foreground shrink-0 text-xs">
            每次识别一个二维码，GIF 仅读首帧。请确认网址可信后再访问。
          </p>
          <Button
            className="min-h-11 w-full shrink-0"
            onClick={() => void copyToClipboard(result || "")}
            disabled={!result || busy}
          >
            复制识别结果
          </Button>
        </section>
      </div>
    </div>
  )
}
