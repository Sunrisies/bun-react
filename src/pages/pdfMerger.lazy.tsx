import { createLazyFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { FileUp, Download, Trash2, MoveUp, MoveDown } from "lucide-react"
import { toast } from "sonner"
import { FileToolShell } from "@/components/FileToolShell"
import { useDropzone } from "react-dropzone"
import { PDFDocument } from 'pdf-lib'
export const Route = createLazyFileRoute("/pdfMerger")({
  component: PdfMergerComponent,
})

function PdfMergerComponent() {
  const [pdfFiles, setPdfFiles] = useState<File[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    onDrop: (acceptedFiles) => {
      setPdfFiles(prev => [...prev, ...acceptedFiles])
      toast.success(`成功添加 ${acceptedFiles.length} 个PDF文件`)
    },
  })

  const handleRemoveFile = (index: number) => {
    setPdfFiles(prev => prev.filter((_, i) => i !== index))
    toast.success("已移除文件")
  }

  const moveFile = (index: number, direction: 'up' | 'down') => {
    setPdfFiles(prev => {
      const newFiles = [...prev]
      if (direction === 'up' && index > 0) {
        [newFiles[index], newFiles[index - 1]] = [newFiles[index - 1], newFiles[index]]
      } else if (direction === 'down' && index < newFiles.length - 1) {
        [newFiles[index], newFiles[index + 1]] = [newFiles[index + 1], newFiles[index]]
      }
      return newFiles
    })
  }

  const mergePDFs = async () => {
    if (pdfFiles.length < 2) {
      toast.error("请至少添加两个PDF文件")
      return
    }

    try {
      setIsProcessing(true)
      const mergedPdf = await PDFDocument.create()

      for (const file of pdfFiles) {
        const fileBuffer = await file.arrayBuffer()
        const pdf = await PDFDocument.load(fileBuffer, {
          ignoreEncryption: true
        })
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
        copiedPages.forEach((page) => {
          mergedPdf.addPage(page)
        })
      }

      const mergedPdfFile = await mergedPdf.save()
      const blob = new Blob([mergedPdfFile], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = `merged_${Date.now()}.pdf`
      link.click()

      URL.revokeObjectURL(url)
      toast.success("PDF合并成功！")
    } catch (error) {
      toast.error("PDF合并失败：" + (error as Error).message)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <FileToolShell title="PDF合并工具" className="max-w-3xl">
        <div className="space-y-4 sm:space-y-6">
          <div
            { ...getRootProps() }
            className="min-h-32 touch-manipulation cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-colors hover:border-blue-300 sm:min-h-40 sm:p-8"
          >
            <input { ...getInputProps() } />
            <FileUp className="h-10 sm:h-12 w-10 sm:w-12 mx-auto mb-3 sm:mb-4 text-blue-500" />
            <p className="text-lg sm:text-xl font-medium text-gray-700 mb-1 sm:mb-2">
              拖放PDF文件至此或点击选择
            </p>
            <p className="text-xs sm:text-sm text-gray-500">支持多个PDF文件</p>
          </div>

          { pdfFiles.length > 0 && (
            <div className="space-y-3 sm:space-y-4">
              <div className="border rounded-lg divide-y">
                { pdfFiles.map((file, index) => (
                  <div
                    key={ index }
                    className="flex items-center justify-between gap-2 p-3 hover:bg-gray-50 sm:p-4"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate text-sm sm:text-base">{ file.name }</p>
                      <p className="text-xs sm:text-sm text-gray-500">
                        { (file.size / 1024 / 1024).toFixed(2) } MB
                      </p>
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 sm:h-9 sm:w-9"
                        onClick={ () => moveFile(index, 'up') }
                        disabled={ index === 0 }
                      >
                        <MoveUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 sm:h-9 sm:w-9"
                        onClick={ () => moveFile(index, 'down') }
                        disabled={ index === pdfFiles.length - 1 }
                      >
                        <MoveDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 sm:h-9 sm:w-9"
                        onClick={ () => handleRemoveFile(index) }
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                )) }
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  variant="destructive"
                  className="w-full sm:w-auto"
                  onClick={ () => setPdfFiles([]) }
                >
                  清空列表
                </Button>
                <Button
                  className="min-h-11 w-full bg-blue-500 hover:bg-blue-600 sm:w-auto"
                  onClick={ mergePDFs }
                  disabled={ isProcessing }
                >
                  { isProcessing ? (
                    <span className="animate-pulse">处理中...</span>
                  ) : (
                    <>
                      <Download className="h-5 w-5 mr-2" />
                      合并并下载
                    </>
                  ) }
                </Button>
              </div>
            </div>
          ) }
        </div>
    </FileToolShell>
  )
}
