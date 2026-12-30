import { useState, useCallback, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Upload,
  Copy,
  Check,
  Trash2,
  X,
  Link2,
  Clock,
  FileImage,
  Settings2,
  ExternalLink,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { createFileRoute } from "@tanstack/react-router"
import { BackButton } from "@/components/BackButton"

interface UploadedFile {
  id: string
  filename: string
  url: string
  uploadTime: string
}
export const Route = createFileRoute("/imageGallery")({
  component: ImageGallery,
})
// 本地存储 Key
const STORAGE_KEY = "sunrise_uploaded_files"
const SETTINGS_KEY = "sunrise_upload_settings"

// 文件名截断函数
function truncateFilename(filename: string, maxLength: number = 24): string {
  if (filename.length <= maxLength) return filename

  const ext = filename.lastIndexOf(".") > 0 ? filename.slice(filename.lastIndexOf(".")) : ""
  const name = filename.slice(
    0,
    filename.lastIndexOf(".") > 0 ? filename.lastIndexOf(".") : filename.length,
  )

  if (name.length <= maxLength - ext.length - 3) return filename

  const truncatedName = name.slice(0, maxLength - ext.length - 3)
  return `${truncatedName}...${ext}`
}

// 格式化时间
function formatTime(isoString: string): string {
  const date = new Date(isoString)
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function ImageGallery() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [saveToLocal, setSaveToLocal] = useState(true)
  const [isInitialized, setIsInitialized] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isDragActive, setIsDragActive] = useState(false)
  const [theme] = useState<"light" | "dark">("light")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [fileToDelete, setFileToDelete] = useState<UploadedFile | null>(null)
  const [showCopyToast, setShowCopyToast] = useState(false)
  const [toastMessage, setToastMessage] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 初始化：从本地存储读取设置和文件列表
  useEffect(() => {
    const savedSettings = localStorage.getItem(SETTINGS_KEY)
    if (savedSettings) {
      const settings = JSON.parse(savedSettings)
      setSaveToLocal(settings.saveToLocal ?? true)
    }

    // 始终尝试从本地存储加载文件
    const savedFiles = localStorage.getItem(STORAGE_KEY)
    console.log("Loaded settings from local storage:", savedFiles)

    if (savedFiles) {
      try {
        setUploadedFiles(JSON.parse(savedFiles))
      } catch (error) {
        console.error("加载本地文件失败:", error)
        localStorage.removeItem(STORAGE_KEY)
      }
    }

    // 标记初始化完成
    setIsInitialized(true)
  }, [])

  // 保存设置到本地存储
  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ saveToLocal }))
  }, [saveToLocal])

  // 当开启保存时，更新本地存储；当关闭保存时，清除本地存储
  useEffect(() => {
    // 只有在初始化完成后才执行此逻辑
    if (!isInitialized) return

    console.log("saveToLocal changed:", saveToLocal)
    if (saveToLocal) {
      console.log("Saving uploaded files to local storage:", uploadedFiles)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(uploadedFiles))
    } else {
      console.log("Clearing local storage because saveToLocal is false")
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [uploadedFiles, saveToLocal, isInitialized])

  // 主题切换
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [theme])

  // 显示 Toast
  const showToast = useCallback((message: string) => {
    setToastMessage(message)
    setShowCopyToast(true)
    setTimeout(() => setShowCopyToast(false), 2000)
  }, [])

  // 复制到剪贴板
  const copyToClipboard = useCallback(
    async (url: string, id?: string) => {
      try {
        await navigator.clipboard.writeText(url)
        if (id) {
          setCopiedId(id)
          setTimeout(() => setCopiedId(null), 2000)
        }
        showToast("链接已复制到剪贴板")
        return true
      } catch {
        showToast("复制失败，请手动复制")
        return false
      }
    },
    [showToast],
  )

  // 上传文件到服务器
  const uploadFile = async (file: File): Promise<UploadedFile> => {
    const formData = new FormData()
    formData.append("payload", file)

    try {
      const response = await fetch("https://api.sunrise1024.top/api/v1/images/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`上传失败: ${response.status} ${response.statusText}`)
      }

      const result = await response.json()

      if (result.code !== 200) {
        throw new Error(result.message || "上传失败")
      }

      const { id, url, filename, created_at } = result.data

      return {
        id: String(id),
        filename: filename || file.name,
        url: url,
        uploadTime: created_at || new Date().toISOString(),
      }
    } catch (error) {
      console.error("上传错误:", error)
      throw error
    }
  }

  // 处理文件上传
  const handleUpload = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return

      setIsUploading(true)
      setUploadProgress(0)

      const imageFiles = files.filter((file) => file.type.startsWith("image/"))
      if (imageFiles.length === 0) {
        showToast("请选择图片文件")
        setIsUploading(false)
        return
      }

      const newFiles: UploadedFile[] = []

      for (let i = 0; i < imageFiles.length; i++) {
        try {
          const uploadedFile = await uploadFile(imageFiles[i])
          newFiles.push(uploadedFile)
          setUploadProgress(((i + 1) / imageFiles.length) * 100)
        } catch {
          showToast(`上传 ${imageFiles[i].name} 失败`)
        }
      }

      if (newFiles.length > 0) {
        setUploadedFiles((prev) => [...newFiles, ...prev])

        // 自动复制第一个（或唯一一个）文件的链接
        if (newFiles.length === 1) {
          await copyToClipboard(newFiles[0].url)
        } else {
          // 多文件上传时复制所有链接
          const allUrls = newFiles.map((f) => f.url).join("\n")
          await copyToClipboard(allUrls)
        }
      }

      setIsUploading(false)
      setUploadProgress(0)
    },
    [copyToClipboard, showToast],
  )

  // 拖拽处理
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragActive(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragActive(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragActive(false)
      const files = Array.from(e.dataTransfer.files)
      handleUpload(files)
    },
    [handleUpload],
  )

  // 粘贴上传
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return

      const files: File[] = []
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile()
          if (file) files.push(file)
        }
      }

      if (files.length > 0) {
        handleUpload(files)
      }
    }

    document.addEventListener("paste", handlePaste)
    return () => document.removeEventListener("paste", handlePaste)
  }, [handleUpload])

  // 删除文件
  const handleDelete = (file: UploadedFile) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== file.id))
    setDeleteDialogOpen(false)
    setFileToDelete(null)
    showToast("已删除")
  }

  // 清空所有记录
  const handleClearAll = () => {
    setUploadedFiles([])
    console.log("Clearing all records, saveToLocal:", saveToLocal)
    showToast("已清空所有记录")
  }

  return (
    <TooltipProvider>
      <div className="min-h-[calc(100dvh-4.04rem)] bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100 transition-colors duration-300 lg:h-[calc(100vh-4.04rem)] dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        {/* Toast 通知 */}
        <div
          className={cn(
            "fixed top-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-white shadow-lg transition-all duration-300 dark:bg-white dark:text-slate-900",
            showCopyToast
              ? "translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-2 opacity-0",
          )}
        >
          <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-600" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>

        {/* Header */}
        <header className="border-red sticky top-0 z-40 h-16 w-full justify-between border border-b border-slate-200/50 bg-white/80 backdrop-blur-xl dark:border-slate-700/50 dark:bg-slate-900/80">
          <div className="flex w-full items-center justify-center p-4">
            <div className="flex w-full max-w-4xl items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600">
                  <FileImage className="h-4 w-4 text-white" />
                </div>
                <h1 className="text-lg font-semibold text-slate-900 dark:text-white">图床上传</h1>
              </div>
              <BackButton />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          {/* Upload Area */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={cn(
              "group relative cursor-pointer rounded-2xl border-2 border-dashed p-8 transition-all duration-300 sm:p-12",
              isUploading && "pointer-events-none",
              isDragActive
                ? "scale-[1.01] border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                : "border-slate-300 bg-white/50 hover:border-blue-400 hover:bg-white dark:border-slate-600 dark:bg-slate-800/30 dark:hover:border-blue-500 dark:hover:bg-slate-800/50",
            )}
          >
            <div className="flex flex-col items-center justify-center text-center">
              <div
                className={cn(
                  "mb-4 flex h-16 w-16 items-center justify-center rounded-full transition-all duration-300",
                  isDragActive
                    ? "scale-110 bg-blue-500 text-white"
                    : "bg-slate-100 text-slate-400 group-hover:bg-blue-100 group-hover:text-blue-500 dark:bg-slate-700 dark:group-hover:bg-blue-900/50",
                )}
              >
                <Upload className="h-8 w-8" />
              </div>
              <p className="mb-1 text-lg font-medium text-slate-700 dark:text-slate-300">
                {isUploading
                  ? "上传中..."
                  : isDragActive
                    ? "释放以上传图片"
                    : "拖放图片到此处，或点击选择"}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                支持 PNG, JPG, JPEG, WebP, GIF, SVG 格式
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                支持 Ctrl+V 粘贴上传 · 上传后自动复制链接
              </p>

              {/* 上传进度 */}
              {isUploading && (
                <div className="mt-6 w-full max-w-xs">
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {Math.round(uploadProgress)}%
                  </p>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/*"
              multiple
              disabled={isUploading}
              onChange={(e) => {
                const files = Array.from(e.target.files || [])
                handleUpload(files)
                e.target.value = ""
              }}
            />
          </div>

          {/* Settings Bar */}
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200/50 bg-white/60 p-4 sm:flex-row sm:items-center dark:border-slate-700/50 dark:bg-slate-800/40">
            <div className="flex items-center gap-3">
              <Settings2 className="h-4 w-4 text-slate-400" />
              <div className="flex items-center gap-2">
                <Switch id="save-local" checked={saveToLocal} onCheckedChange={setSaveToLocal} />
                <Label
                  htmlFor="save-local"
                  className="cursor-pointer text-sm text-slate-600 dark:text-slate-400"
                >
                  保存上传记录到本地
                </Label>
              </div>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {uploadedFiles.length} 条记录
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearAll}
                  className="text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400"
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  清空
                </Button>
              </div>
            )}
          </div>

          {/* File List */}
          {uploadedFiles.length > 0 && (
            <div className="mt-6 space-y-2">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400">
                <Link2 className="h-4 w-4" />
                上传记录
              </h3>

              <div className="space-y-2">
                {uploadedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="group flex items-center gap-3 rounded-xl border border-slate-200/50 bg-white p-3 transition-colors hover:border-blue-300 dark:border-slate-700/50 dark:bg-slate-800/60 dark:hover:border-blue-600"
                  >
                    {/* 文件图标 */}
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40">
                      <FileImage className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>

                    {/* 文件信息 */}
                    <div className="min-w-0 flex-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="cursor-default truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                            {truncateFilename(file.filename)}
                          </p>
                        </TooltipTrigger>
                        {file.filename.length > 24 && (
                          <TooltipContent>
                            <p>{file.filename}</p>
                          </TooltipContent>
                        )}
                      </Tooltip>

                      <div className="mt-0.5 flex items-center gap-2">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span className="text-xs text-slate-400">
                          {formatTime(file.uploadTime)}
                        </span>
                      </div>
                    </div>

                    {/* URL 预览 */}
                    <div className="hidden max-w-[200px] min-w-0 flex-1 sm:block">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="cursor-default truncate text-xs text-slate-400">
                            {file.url}
                          </p>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-md">
                          <p className="text-xs break-all">{file.url}</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    {/* 操作按钮 */}
                    <div className="flex items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                            onClick={(e) => {
                              e.stopPropagation()
                              copyToClipboard(file.url, file.id)
                            }}
                          >
                            {copiedId === file.id ? (
                              <Check className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>复制链接</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                            onClick={(e) => {
                              e.stopPropagation()
                              window.open(file.url, "_blank")
                            }}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>打开链接</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-500 dark:hover:text-red-400"
                            onClick={(e) => {
                              e.stopPropagation()
                              setFileToDelete(file)
                              setDeleteDialogOpen(true)
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>删除</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {uploadedFiles.length === 0 && (
            <div className="mt-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                <Link2 className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              </div>
              <p className="text-slate-400 dark:text-slate-500">暂无上传记录</p>
              <p className="mt-1 text-sm text-slate-400 dark:text-slate-500">
                上传图片后，链接将显示在这里
              </p>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="fixed right-0 bottom-0 left-0 bg-gradient-to-t from-slate-50 to-transparent py-3 text-center text-xs text-slate-400 dark:from-slate-950 dark:text-slate-500">
          <p>图床上传工具 · 简洁高效</p>
        </footer>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>确认删除</DialogTitle>
              <DialogDescription>
                确定要删除「{fileToDelete ? truncateFilename(fileToDelete.filename) : ""}
                」的记录吗？此操作无法撤销。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                取消
              </Button>
              <Button
                variant="destructive"
                onClick={() => fileToDelete && handleDelete(fileToDelete)}
              >
                删除
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}
