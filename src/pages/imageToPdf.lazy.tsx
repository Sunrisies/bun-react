import { createLazyFileRoute } from "@tanstack/react-router"
import { useState, useCallback, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Trash2, Upload, Download, Grid, Image as ImageIcon, Info } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useDropzone } from "react-dropzone"
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  UniqueIdentifier,
} from "@dnd-kit/core"
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { SortableImageItem } from "@/components/sortable-item"
import jsPDF from "jspdf"
import { BackButton } from "@/components/BackButton"

export const Route = createLazyFileRoute("/imageToPdf")({
  component: ImageToPdfConverter,
})
interface ILayout {
  x: number
  y: number
  width: number
  height: number
}
interface ImageFile {
  id: string
  url: string
  name: string
  size?: number
}

interface PageLayout {
  imagesPerPage: number
}

function ImageToPdfConverter() {
  const [images, setImages] = useState<ImageFile[]>([])
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null)
  const [pageLayout, setPageLayout] = useState<PageLayout>({
    imagesPerPage: 1,
  })

  // 使用传感器来更好地处理拖拽
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  )

  // 清理图片URL - 改为在组件卸载时清理，而不是每次images变化时清理
  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.url))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // 移除images依赖，只在组件卸载时执行

  // 修改后的onDrop处理函数
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const validFiles = acceptedFiles.filter((file) => {
      if (!file.type.startsWith("image/")) {
        toast.error(`文件 ${file.name} 不是有效的图片类型`)
        return false
      }
      return true
    })

    // 验证图片有效性
    const imagePromises = validFiles.map((file) => {
      return new Promise<ImageFile | null>((resolve) => {
        const objectUrl = URL.createObjectURL(file) // 单独保存URL引用
        const img = new Image()
        img.src = objectUrl
        img.onload = () => {
          resolve({
            id: Math.random().toString(36).substr(2, 9),
            url: objectUrl, // 使用保存的URL引用
            name: file.name,
            size: file.size,
          })
        }
        img.onerror = () => {
          toast.error(`文件 ${file.name} 无法被识别为图片`)
          URL.revokeObjectURL(objectUrl)
          resolve(null)
        }
      })
    })

    Promise.all(imagePromises).then((results) => {
      const newImages = results.filter((img): img is ImageFile => img !== null)
      setImages((prev) => [...prev, ...newImages])

      if (newImages.length > 0) {
        toast.success(`成功添加 ${newImages.length} 张图片`)
      }
    })
  }, [])

  // Dropzone配置
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"],
    },
    maxFiles: 100,
    multiple: true,
  })

  // 拖拽排序逻辑
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (active.id !== over?.id) {
      setImages((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id)
        const newIndex = items.findIndex((i) => i.id === over?.id)

        // 创建新数组，但保留原始URL引用
        const newItems = items.map((item) => ({ ...item }))
        return arrayMove(newItems, oldIndex, newIndex)
      })
      toast.success("图片顺序已更新")
    }
    setActiveId(null)
  }

  // 计算PDF中每张图片的尺寸和位置（支持最多6张）
  const calculateImageLayout = (
    pageWidth: number,
    pageHeight: number,
    imageCount: number,
  ): ILayout[] => {
    const margin = 10
    const spacing = 5

    // 预先计算常用值
    const availableWidth = pageWidth - 2 * margin
    const availableHeight = pageHeight - 2 * margin

    // 辅助函数：创建单个布局项
    const createLayoutItem = (x: number, y: number, width: number, height: number): ILayout => ({
      x,
      y,
      width,
      height,
    })

    // 辅助函数：创建水平布局
    const createHorizontalLayout = (count: number): ILayout[] => {
      const itemWidth = (availableWidth - (count - 1) * spacing) / count
      return Array.from({ length: count }, (_, i) =>
        createLayoutItem(margin + i * (itemWidth + spacing), margin, itemWidth, availableHeight),
      )
    }

    // 辅助函数：创建网格布局
    const createGridLayout = (rows: number, cols: number): ILayout[] => {
      const cellWidth = (availableWidth - (cols - 1) * spacing) / cols
      const cellHeight = (availableHeight - (rows - 1) * spacing) / rows

      const layout: ILayout[] = []
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          layout.push(
            createLayoutItem(
              margin + col * (cellWidth + spacing),
              margin + row * (cellHeight + spacing),
              cellWidth,
              cellHeight,
            ),
          )
        }
      }
      return layout
    }

    // 使用垂直布局
    const isHorizontal = false

    switch (imageCount) {
      case 1:
        return [createLayoutItem(margin, margin, availableWidth, availableHeight)]

      case 2:
        return createHorizontalLayout(2)

      case 3:
        return createHorizontalLayout(3)

      case 4:
        // 2×2 grid layout
        return createGridLayout(2, 2)

      case 5:
        if (isHorizontal) {
          // 水平布局：5张图片并排
          return createHorizontalLayout(5)
        } else {
          // 垂直布局：上2下3
          const topRowHeight = availableHeight * 0.4 - spacing
          const bottomRowHeight = availableHeight * 0.6

          // 第一行：2张图片
          const topRow = createGridLayout(1, 2).map((item) => ({
            ...item,
            height: topRowHeight,
          }))

          // 第二行：3张图片
          const bottomRow = createGridLayout(1, 3).map((item) => ({
            ...item,
            y: item.y + topRowHeight + spacing,
            height: bottomRowHeight,
          }))

          return [...topRow, ...bottomRow]
        }

      case 6:
        // 2×3 grid layout (2 rows, 3 columns)
        return createGridLayout(2, 3)

      default:
        return createHorizontalLayout(imageCount)
    }
  }

  // 生成PDF
  const generatePdf = async () => {
    if (images.length === 0) {
      toast.error("请先添加图片")
      return
    }

    try {
      // 创建一个新数组，避免直接修改原始数组
      const sortedImages = [...images]

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      })

      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()

      // 根据每页图片数量计算布局
      const imagesPerPage = Math.min(pageLayout.imagesPerPage, 6) // 限制最多6张
      const layout = calculateImageLayout(pageWidth, pageHeight, imagesPerPage)

      // 按布局排列图片
      for (let i = 0; i < sortedImages.length; i++) {
        const img = sortedImages[i]
        const layoutIndex = i % imagesPerPage

        // 如果当前页已满或不是第一张图片，且需要换页
        if (i > 0 && layoutIndex === 0) {
          pdf.addPage("a4", "portrait")
        }

        // 使用 fetch 和 createObjectURL 确保图片数据正确加载
        try {
          const response = await fetch(img.url)
          const blob = await response.blob()
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.onerror = reject
            reader.readAsDataURL(blob)
          })

          const imgElement = new Image()
          imgElement.src = dataUrl

          await new Promise<void>((resolve, reject) => {
            imgElement.onload = () => {
              try {
                const { x, y, width, height } = layout[layoutIndex]

                // 保持图片比例
                const imgRatio = imgElement.width / imgElement.height
                const layoutRatio = width / height

                let drawWidth = width
                let drawHeight = height
                let drawX = x
                let drawY = y

                if (imgRatio > layoutRatio) {
                  // 图片更宽，以宽度为准
                  drawHeight = width / imgRatio
                  drawY = y + (height - drawHeight) / 2
                } else {
                  // 图片更高，以高度为准
                  drawWidth = height * imgRatio
                  drawX = x + (width - drawWidth) / 2
                }

                pdf.addImage(dataUrl, "JPEG", drawX, drawY, drawWidth, drawHeight)
                resolve()
              } catch (error) {
                reject(error)
              }
            }

            imgElement.onerror = () => {
              reject(new Error(`无法加载图片: ${img.name}`))
            }
          })
        } catch (error) {
          console.error(`处理图片 ${img.name} 时出错:`, error)
          toast.error(`处理图片 ${img.name} 时出错`)
        }
      }

      // 生成文件名
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:]/g, "-")
      pdf.save(`图片转PDF-${timestamp}.pdf`)

      toast.success("PDF生成成功！")
    } catch (error) {
      console.error("生成PDF时出错:", error)
      toast.error(`生成PDF失败: ${error instanceof Error ? error.message : "未知错误"}`)
    }
  }

  // 更新每页图片数量
  const handleImagesPerPageChange = (value: string) => {
    const newValue = parseInt(value)
    setPageLayout((prev) => ({
      ...prev,
      imagesPerPage: newValue,
    }))

    // 根据选择的数量给出提示
    const layoutTips = {
      1: "全屏显示，适合高质量图片",
      2: "垂直排列，适合对比展示",
      3: "垂直均分，适合连续内容",
      4: "2×2网格，均衡布局",
      5: "2+3布局，上2下3",
      6: "2×3网格，紧凑展示",
    }

    toast.success(
      `已设置为每页${newValue}张图片 - ${layoutTips[newValue as keyof typeof layoutTips]}`,
    )
  }

  return (
    <div className="min-h-[calc(100dvh-4.2rem)] overflow-hidden p-2 sm:p-4 md:p-6 lg:h-[calc(100vh-4.2rem)]">
      <Card className="mx-auto flex h-full w-full max-w-6xl flex-col rounded-2xl shadow-xl">
        <CardHeader className="flex-shrink-0">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <CardTitle className="text-xl font-bold text-gray-800 sm:text-2xl">
                图片转PDF工具
              </CardTitle>
              {/* 使用提示 - 悬浮图标 */}
              <div className="group relative inline-block flex-shrink-0">
                <div className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-blue-100 text-blue-600 transition-colors hover:bg-blue-200 sm:h-8 sm:w-8">
                  <Info className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="invisible absolute top-full left-1/2 z-50 mt-3 w-72 -translate-x-1/2 transform rounded-lg border border-gray-200 bg-white p-4 opacity-0 shadow-lg transition-all duration-200 group-hover:visible group-hover:opacity-100 sm:w-80">
                  <div className="absolute top-0 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 transform border-t border-l border-gray-200 bg-white"></div>
                  <h4 className="mb-2 font-medium text-gray-800">💡 使用提示</h4>
                  <ul className="space-y-1 text-sm text-gray-700">
                    <li>• 拖拽图片可调整生成PDF时的顺序</li>
                    <li>• 每页可设置显示1-6张图片，自动调整布局</li>
                    <li>• 生成的PDF会自动保持图片原始比例</li>
                  </ul>
                </div>
              </div>
            </div>
            <BackButton />
          </div>
        </CardHeader>

        <CardContent className="min-h-0 flex-1 p-0">
          <div className="flex h-full flex-col lg:flex-row">
            {/* 左侧区域：上传和设置 — 不滚动 */}
            <div className="flex flex-col gap-4 border-gray-200 p-4 sm:p-6 lg:w-1/2 lg:flex-shrink-0 lg:border-r">
              {/* 上传区域 */}
              <div
                {...getRootProps()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-all duration-300 ease-in-out sm:p-8 ${
                  isDragActive
                    ? "scale-[1.02] border-blue-500 bg-blue-50 shadow-lg"
                    : "border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                } `}
              >
                <input {...getInputProps()} />
                <div className="space-y-3">
                  <Upload className="mx-auto h-8 w-8 text-blue-500 sm:h-10 sm:w-10" />
                  <div>
                    <p className="text-base font-medium text-gray-700 sm:text-lg">
                      {isDragActive ? "松开鼠标上传图片" : "拖放图片到此处或点击上传"}
                    </p>
                    <p className="mt-2 text-xs text-gray-500 sm:text-sm">
                      支持 JPG, PNG, GIF, WebP, BMP 格式
                    </p>
                    <p className="mt-1 text-xs text-gray-400">最多可上传100张图片</p>
                  </div>
                  <Button variant="outline" size="sm">
                    选择图片
                  </Button>
                </div>
              </div>

              {/* 每页图片数量设置 */}
              <div className="space-y-2">
                <label
                  htmlFor="images-per-page"
                  className="flex items-center gap-1 text-sm text-gray-700"
                >
                  <Grid className="h-4 w-4 text-gray-500" />
                  每页数量:
                </label>
                <select
                  id="images-per-page"
                  value={pageLayout.imagesPerPage}
                  onChange={(e) => handleImagesPerPageChange(e.target.value)}
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="1">1张（全屏显示）</option>
                  <option value="2">2张（垂直排列）</option>
                  <option value="3">3张（垂直均分）</option>
                  <option value="4">4张（2×2网格）</option>
                  <option value="5">5张（上2下3布局）</option>
                  <option value="6">6张（2×3网格）</option>
                </select>
              </div>

              {/* 操作按钮 */}
              {images.length > 0 && (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    onClick={generatePdf}
                    className="w-full bg-blue-500 hover:bg-blue-600 sm:w-auto"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    生成PDF文件
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setImages([])
                      toast.success("已清空所有图片")
                    }}
                    className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 sm:w-auto"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    清空所有
                  </Button>
                </div>
              )}

              {/* 布局预览与统计 — 仅桌面端显示 */}
              {images.length > 0 && (
                <div className="hidden space-y-3 border-t border-gray-200 pt-4 lg:block">
                  <h4 className="text-sm font-medium text-gray-700">📐 布局预览</h4>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p className="flex justify-between">
                      <span>每页图片数量:</span>
                      <span className="font-medium">{pageLayout.imagesPerPage}张</span>
                    </p>
                    <p className="text-xs text-gray-500">
                      {pageLayout.imagesPerPage === 1 && "单张全屏显示"}
                      {pageLayout.imagesPerPage === 2 && "垂直排列，适合对比展示"}
                      {pageLayout.imagesPerPage === 3 && "垂直均分，适合连续内容"}
                      {pageLayout.imagesPerPage === 4 && "2×2网格，均衡布局"}
                      {pageLayout.imagesPerPage === 5 && "上2下3布局，灵活展示"}
                      {pageLayout.imagesPerPage === 6 && "2×3网格，紧凑展示"}
                    </p>
                  </div>
                  <div className="rounded bg-gray-50 p-3 text-sm text-gray-600">
                    <p>
                      已选择 <span className="font-bold text-blue-600">{images.length}</span> 张图片
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      预计页数:{" "}
                      <span className="font-bold">
                        {Math.ceil(images.length / pageLayout.imagesPerPage)}
                      </span>{" "}
                      页
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 右侧区域：图片预览 — 可滚动 */}
            <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-6">
              <div className="mb-4 flex flex-shrink-0 items-center justify-between">
                <h3 className="text-sm font-medium text-gray-700 sm:text-base">
                  图片预览（{images.length}张）
                </h3>
                {images.length > 0 && (
                  <p className="text-xs text-gray-500 sm:text-sm">拖拽图片调整顺序</p>
                )}
              </div>

              {images.length > 0 ? (
                <div className="min-h-0 flex-1 overflow-y-auto pr-3">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={images.map((img) => img.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-3">
                        {images.map((img, index) => (
                          <div
                            key={img.id}
                            className="relative flex items-start gap-2 pl-8 sm:pl-9"
                          >
                            {/* 序号标记 */}
                            <div className="absolute top-1/2 left-0 flex h-6 w-6 -translate-y-1/2 transform items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-700 sm:h-7 sm:w-7">
                              {index + 1}
                            </div>
                            <div className="min-w-0 flex-1">
                              <SortableImageItem
                                id={img.id}
                                image={img}
                                onDelete={(id) => {
                                  setImages((prev) => prev.filter((i) => i.id !== id))
                                  toast.success("图片已删除")
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </SortableContext>
                    <DragOverlay>
                      {activeId ? (
                        <div className="flex rotate-1 items-center gap-3 rounded-lg border-2 border-blue-500 bg-white p-3 opacity-80 shadow-xl">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-700">
                            {images.findIndex((img) => img.id === activeId) + 1}
                          </div>
                          <img
                            src={images.find((img) => img.id === activeId)?.url || ""}
                            alt="拖拽中"
                            className="h-12 w-12 rounded object-cover"
                          />
                          <span className="max-w-[200px] truncate font-medium">
                            {images.find((img) => img.id === activeId)?.name}
                          </span>
                        </div>
                      ) : null}
                    </DragOverlay>
                  </DndContext>
                </div>
              ) : (
                // 无数据状态
                <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                  <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-gray-100 to-gray-200 sm:h-32 sm:w-32">
                    <ImageIcon className="h-12 w-12 text-gray-400 sm:h-16 sm:w-16" />
                  </div>
                  <h3 className="mb-2 text-lg font-medium text-gray-700 sm:text-xl">暂无图片</h3>
                  <p className="max-w-md text-sm text-gray-500 sm:text-base">
                    上传一些图片来开始创建您的PDF文档
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
