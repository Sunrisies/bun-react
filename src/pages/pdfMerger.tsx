import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { FileUp, Download, Trash2, MoveUp, MoveDown } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useDropzone } from "react-dropzone"
import { PDFDocument } from 'pdf-lib'
import { BackButton } from "@/components/BackButton"
export const Route = createFileRoute("/pdfMerger")({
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
    <div className="h-[calc(100vh-4.2rem)] p-4 md:p-6 overflow-hidden">
      <Card className="w-full max-w-3xl mx-auto h-full flex flex-col rounded-2xl shadow-xl">
        <CardHeader className="flex-shrink-0">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle className="text-xl sm:text-2xl font-bold text-gray-800">
              PDF合并工具
            </CardTitle>
            <BackButton />
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto min-h-0 space-y-4 sm:space-y-6 p-4 sm:p-6">
          <div
            { ...getRootProps() }
            className="border-2 border-dashed rounded-xl p-6 sm:p-8 text-center cursor-pointer transition-all hover:border-blue-300"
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
                    className="p-3 sm:p-4 flex items-center justify-between hover:bg-gray-50 gap-2"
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
                        className="h-8 w-8 sm:h-9 sm:w-9"
                        onClick={ () => moveFile(index, 'up') }
                        disabled={ index === 0 }
                      >
                        <MoveUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 sm:h-9 sm:w-9"
                        onClick={ () => moveFile(index, 'down') }
                        disabled={ index === pdfFiles.length - 1 }
                      >
                        <MoveDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 sm:h-9 sm:w-9"
                        onClick={ () => handleRemoveFile(index) }
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                )) }
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <Button
                  variant="destructive"
                  className="w-full sm:w-auto"
                  onClick={ () => setPdfFiles([]) }
                >
                  清空列表
                </Button>
                <Button
                  className="bg-blue-500 hover:bg-blue-600 w-full sm:w-auto"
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
        </CardContent>
      </Card>
    </div>
  )
}