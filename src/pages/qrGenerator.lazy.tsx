import { createLazyFileRoute, useNavigate } from "@tanstack/react-router"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import QRCode from "qrcode"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { QrImageReader } from "@/components/QrImageReader"

export const Route = createLazyFileRoute("/qrGenerator")({
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const [textInput, setTextInput] = useState("")
  const [qrCodeImage, setQrCodeImage] = useState("")
  const [generating, setGenerating] = useState(false)
  const [qrOptions, setQrOptions] = useState({
    errorCorrectionLevel: "H",
    margin: 4,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
    width: 256,
    // 新增配置项
    style: {
      template: "default",
      dotStyle: "square", // square, rounded, dots
      cornerStyle: "square", // square, rounded, dots
      cornerDotStyle: "square", // square, rounded, dots
      cornerSquareStyle: "square", // square, rounded, dots
    },
    logo: {
      image: null as string | null,
      width: 60,
      height: 60,
      opacity: 0.8,
      margin: 5,
    },
  })

  const generateQrCode = async () => {
    if (generating) return
    if (!textInput.trim()) {
      toast.error("请输入需要生成二维码的内容")
      return
    }
    if (qrOptions.color.dark.toLowerCase() === qrOptions.color.light.toLowerCase()) {
      toast.error("前景色和背景色不能相同")
      return
    }
    setGenerating(true)
    setQrCodeImage("")
    try {
      const response = await QRCode.toDataURL(textInput, {
        errorCorrectionLevel: qrOptions.errorCorrectionLevel as "L" | "M" | "Q" | "H",
        margin: qrOptions.margin,
        color: {
          dark: qrOptions.color.dark,
          light: qrOptions.color.light,
        },
        width: qrOptions.width,
      })
      setQrCodeImage(response)
    } catch (error) {
      toast.error(
        error instanceof Error && /too big|amount of data|version/i.test(error.message)
          ? "内容过长，请减少文字或使用较低的纠错级别"
          : "生成二维码失败，请重试",
      )
      console.error("生成二维码时出错：", error)
    } finally {
      setGenerating(false)
    }
  }

  const downloadQrCode = () => {
    if (!qrCodeImage) return
    const link = document.createElement("a")
    link.href = qrCodeImage
    link.download = "qrcode.png"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const copyQrCode = async () => {
    try {
      const imgData = qrCodeImage
      const blob = await fetch(imgData).then((res) => res.blob())
      const item = new ClipboardItem({ "image/png": blob })
      await navigator.clipboard.write([item])
      toast.success("二维码已复制到剪贴板")
    } catch (error) {
      toast.error("复制二维码失败")
      console.error("复制二维码时出错：", error)
    }
  }

  return (
    <div className="min-h-[calc(100dvh-4.2rem)] p-2 sm:p-4 lg:h-[calc(100dvh-4.2rem)] lg:min-h-0 lg:overflow-hidden">
      <Card className="mx-auto flex w-full max-w-5xl flex-col gap-0 py-0 lg:h-full lg:min-h-0 dark:border-gray-700 dark:bg-gray-800">
        <CardHeader className="flex-shrink-0 border-b px-3 py-3 sm:px-4 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <CardTitle className="dark:text-gray-100">二维码工具</CardTitle>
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
        <CardContent className="flex min-h-0 flex-1 flex-col p-3 sm:p-4 lg:overflow-hidden">
          <Tabs defaultValue="generate" className="min-h-0 min-w-0 flex-1 gap-3">
            <TabsList className="grid h-11 w-full shrink-0 grid-cols-2">
              <TabsTrigger value="generate">生成二维码</TabsTrigger>
              <TabsTrigger value="recognize">识别二维码</TabsTrigger>
            </TabsList>
            <TabsContent
              value="generate"
              className="min-h-0 lg:[scrollbar-width:none] lg:overflow-y-auto lg:[&::-webkit-scrollbar]:hidden"
            >
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="qr-content">内容</Label>
                    <Input
                      id="qr-content"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="输入内容以生成二维码"
                      onKeyUp={(e) => e.key === "Enter" && generateQrCode()}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>纠错级别</Label>
                    <Select
                      value={qrOptions.errorCorrectionLevel}
                      onValueChange={(value) =>
                        setQrOptions((prev) => ({ ...prev, errorCorrectionLevel: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="L">低 (7%)</SelectItem>
                        <SelectItem value="M">中 (15%)</SelectItem>
                        <SelectItem value="Q">较高 (25%)</SelectItem>
                        <SelectItem value="H">高 (30%)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>边距大小 ({qrOptions.margin})</Label>
                    <Slider
                      value={[qrOptions.margin]}
                      min={0}
                      max={10}
                      step={1}
                      onValueChange={([value]) =>
                        setQrOptions((prev) => ({ ...prev, margin: value }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>前景色</Label>
                    <Input
                      type="color"
                      value={qrOptions.color.dark}
                      onChange={(e) =>
                        setQrOptions((prev) => ({
                          ...prev,
                          color: { ...prev.color, dark: e.target.value },
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>背景色</Label>
                    <Input
                      type="color"
                      value={qrOptions.color.light}
                      onChange={(e) =>
                        setQrOptions((prev) => ({
                          ...prev,
                          color: { ...prev.color, light: e.target.value },
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>尺寸 ({qrOptions.width}px)</Label>
                    <Slider
                      value={[qrOptions.width]}
                      min={128}
                      max={512}
                      step={32}
                      onValueChange={([value]) =>
                        setQrOptions((prev) => ({ ...prev, width: value }))
                      }
                    />
                  </div>

                  <Button className="w-full" disabled={generating} onClick={generateQrCode}>
                    {generating ? "生成中…" : "生成二维码"}
                  </Button>
                </div>

                <div className="space-y-4">
                  {qrCodeImage ? (
                    <>
                      <div className="flex min-h-[300px] items-center justify-center rounded-lg border-2 border-dashed p-4">
                        <img
                          src={qrCodeImage}
                          alt="二维码"
                          style={{
                            maxWidth: "100%",
                            height: "auto",
                          }}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button className="flex-1" onClick={downloadQrCode}>
                          下载二维码
                        </Button>
                        <Button className="flex-1" onClick={copyQrCode}>
                          复制二维码
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed bg-gray-50 p-8 text-gray-400">
                      <svg
                        className="h-16 w-16"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4v1m6 11h2m-6 0h-2m4-7a4 4 0 11-8 0 4 4 0 018 0z"
                        />
                      </svg>
                      <p className="text-center">等待生成二维码</p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
            <TabsContent value="recognize" className="min-h-0 lg:overflow-hidden">
              <QrImageReader />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
