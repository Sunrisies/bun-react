import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useEffect, useRef } from "react"

export const Route = createFileRoute("/")({
  component: Index,
})

function Index() {
  const navigate = useNavigate()
  const observerRef = useRef<IntersectionObserver | null>(null)

  // 原有的滚动动画和状态恢复逻辑
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        if (window.history && "scrollRestoration" in window.history) {
          window.history.scrollRestoration = "manual"
        }
        const raw = sessionStorage.getItem("HOME_STATE")
        if (raw) {
          const parsed = JSON.parse(raw)
          const y = Number(parsed?.scrollY || 0)
          if (!Number.isNaN(y) && y > 0) {
            requestAnimationFrame(() => {
              window.scrollTo({ top: y, behavior: "auto" })
            })
          }
        }

        // 滚动动画初始化
        observerRef.current = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("animate-fade-in")
                observerRef.current?.unobserve(entry.target)
              }
            })
          },
          {
            threshold: 0.1,
            rootMargin: "0px 0px -50px 0px",
          },
        )

        // 观察所有需要动画的元素
        const animatedElements = document.querySelectorAll(".animate-on-scroll")
        animatedElements.forEach((el) => {
          observerRef.current?.observe(el)
        })

        return () => {
          observerRef.current?.disconnect()
        }
      }
    } catch {
      // 静默处理错误
    }
  }, [])

  const handleEnterTool = (path: string) => {
    try {
      const state = {
        scrollY: typeof window !== "undefined" ? window.scrollY : 0,
      }
      sessionStorage.setItem("HOME_STATE", JSON.stringify(state))
    } catch {
      // 静默处理错误
    }
    navigate({ to: path })
  }
  const categories = [
    {
      title: "文件处理工具",
      items: [
        {
          title: "PDF合并",
          description: "PDF合并",
          path: "/pdfMerger",
        },
        {
          title: "PDF转Word",
          description: "PDF转Word",
          path: "/pdfToWord",
        },
        {
          title: "PDF拆分",
          description: "PDF拆分",
          path: "/pdfSplitter",
        },
        {
          title: "图片转PDF",
          description: "合并多张图片为PDF文件",
          path: "/imageToPdf",
        },
        {
          title: "图片压缩工具",
          description: "图片压缩工具",
          path: "/imageCompressor",
        },
        {
          title: "视频转GIF",
          description: "转换视频片段为GIF动图",
          path: "/videoToGif",
        },
        {
          title: "图片转base64",
          description: "图片转base64",
          path: "/base64Converter",
        },
        {
          title: "上传文件",
          description: "上传文件",
          path: "/fileUploader",
        },
        {
          title: "图片信息查看器",
          description: "支持查看图片信息",
          path: "/imageMetadata",
        },
        {
          title: "图片水印工具",
          description: "支持给图片添加文字水印，可批量处理",
          path: "/watermark",
        },
        {
          title: "图库",
          description: "图片浏览与管理工具，支持缩放、旋转等操作",
          path: "/imageGallery",
        },
        {
          title: "音频MD5计算",
          description: "计算音频文件的MD5哈希值",
          path: "/audioMd5",
        },
      ],
    },
    {
      title: "编码转换工具",
      items: [
        {
          title: "jsonToTs",
          description: "将JSON转换为TypeScript interface 类型定义",
          path: "/jsonToTs",
        },
        {
          title: "hex跟字符串互转",
          description: "支持hex跟字符串互转",
          path: "/hexStringConverter",
        },
        {
          title: "颜色转换器",
          description: "16进制颜色跟RGB颜色互转",
          path: "/colorConverter",
        },
        {
          title: "时间戳转换",
          description: "支持时间戳转换",
          path: "/timestampConverter",
        },
        {
          title: "YAML/JSON转换",
          description: "支持YAML和JSON格式互转",
          path: "/yamlJsonConverter",
        },
        {
          title: "CSV/JSON转换",
          description: "支持CSV和JSON格式互转，支持自定义分隔符",
          path: "/csvJsonConverter",
        },
      ],
    },
    {
      title: "网络工具",
      items: [
        {
          title: "websocket客户端",
          description: "支持websocket客户端",
          path: "/websocketClient",
        },
        {
          title: "MQTT客户端",
          description: "支持MQTT消息发布订阅",
          path: "/mqttClient",
        },
        {
          title: "http状态码",
          description: "http状态码",
          path: "/httpStatus",
        },
        {
          title: "http请求头",
          description: "http请求头",
          path: "/httpHeaders",
        },
        {
          title: "端口工具",
          description: "端口工具",
          path: "/portTable",
        },
        {
          title: "URL解析器",
          description: "解析URL的各个组成部分",
          path: "/urlParser",
        },
      ],
    },
    {
      title: "坐标/地理工具",
      items: [
        {
          title: "地图坐标工具",
          description: "支持输入坐标、点击地图获取坐标、批量导入",
          path: "/leafletMap",
        },
        {
          title: "经纬度之间距离计算",
          description: "计算两个经纬度之间的距离",
          path: "/calculateDistance",
        },
        {
          title: "WGS84坐标系与GCJ02坐标系互转",
          description: "WGS84坐标系与GCJ02坐标系互转",
          path: "/coordinate",
        },
      ],
    },
    {
      title: "开发辅助工具",
      items: [
        {
          title: "JSON格式化",
          description: "JSON格式化",
          path: "/jsonFormatter",
        },
        {
          title: "CSS格式化",
          description: "CSS代码格式化工具",
          path: "/cssFormatter",
        },
        {
          title: "CSS渐变生成器",
          description: "可视化生成线性、径向、锥形渐变",
          path: "/gradientGenerator",
        },
        {
          title: "SCSS转CSS",
          description: "SCSS代码转换为CSS代码",
          path: "/scssConverter",
        },
        {
          title: "ascii码对应表",
          description: "ascii码对应表",
          path: "/asciiTable",
        },
        {
          title: "二维码工具",
          description: "生成二维码、识别图片中的二维码内容",
          path: "/qrGenerator",
        },
        {
          title: "JavaScript格式化",
          description: "JavaScript代码格式化工具",
          path: "/jsFormatter",
        },
        {
          title: "html转js",
          description: "html转js",
          path: "/htmlJsConverter",
        },
        {
          title: "文本对比工具",
          description: "对比两段文本的差异，支持高亮显示",
          path: "/textDiff",
        },
        {
          title: "字数统计",
          description: "统计文本的字数、字符数、行数等",
          path: "/wordCounter",
        },
        {
          title: "大小写转换",
          description: "UPPER/lower/Camel/Pascal/snake/kebab等多种格式",
          path: "/caseConverter",
        },
        {
          title: "字符串编码器",
          description: "URL/HTML/Base64/Unicode编码解码",
          path: "/stringEncoder",
        },
        {
          title: "UUID生成器",
          description: "生成UUID v4/v7，支持多种格式",
          path: "/uuidGenerator",
        },
        {
          title: "Hash计算器",
          description: "计算文本或文件的MD5/SHA1/SHA256/SHA512等Hash值",
          path: "/hashCalculator",
        },
        {
          title: "JWT解码器",
          description: "解码和解析JWT Token，查看Header、Payload和签名",
          path: "/jwtDecoder",
        },
        {
          title: "JWT生成器",
          description: "创建和签名JWT Token，支持HMAC算法",
          path: "/jwtGenerator",
        },
        {
          title: "对称加密/解密",
          description: "支持AES-CBC/GCM/CTR加密和解密",
          path: "/symmetricCrypto",
        },
        {
          title: "密码生成器",
          description: "生成安全的随机密码，支持自定义长度和字符类型",
          path: "/passwordGenerator",
        },
        {
          title: "RSA密钥对生成",
          description: "生成RSA公私钥对，支持PEM和JWK格式",
          path: "/rsaKeyGenerator",
        },
        {
          title: "随机数生成器",
          description: "生成指定范围随机数，支持不重复模式",
          path: "/randomGenerator",
        },
        {
          title: "进制转换器",
          description: "二进制、八进制、十进制、十六进制互转",
          path: "/baseConverter",
        },
        {
          title: "单位转换器",
          description: "长度、重量、温度、面积、体积、速度等单位转换",
          path: "/unitConverter",
        },
        {
          title: "日期计算器",
          description: "计算两个日期的差值，或日期加减计算",
          path: "/dateCalculator",
        },
        {
          title: "Cron表达式解析",
          description: "解析和生成Cron表达式，查看执行时间",
          path: "/cronParser",
        },
        {
          title: "Markdown转微信公众号",
          description: "Markdown格式转换为微信公众号格式",
          path: "/markdownToWechat",
        },
        {
          title: "Markdown转PDF",
          description: "导入Markdown文档，预览并直接导出PDF",
          path: "/markdownToPdf",
        },
      ],
    },

    {
      title: "其他工具",
      items: [
        {
          title: "转盘抽奖",
          description: "自定义奖项的转盘抽奖工具",
          path: "/wheelSpinner",
        },
        {
          title: "signature",
          description: "签名生成器",
          path: "/signature",
        },
        {
          title: "浏览器标签",
          description: "支持导入浏览器标签数据",
          path: "/browserTabs",
        },
        {
          title: "五子棋",
          description: "经典五子棋小游戏，双人对战",
          path: "/gomoku",
        },
      ],
    },
  ]

  return (
    <main className="relative min-h-screen overflow-x-hidden px-4 py-6 sm:px-6 md:px-10 lg:px-20 lg:py-8">
      <div className="relative">
        {/* Hero Section */}
        <div className="animate-on-scroll mx-auto mb-12 max-w-7xl text-center opacity-0">
          <div className="mb-4 inline-block rounded-full border border-blue-200/50 bg-gradient-to-r from-blue-500/10 to-purple-500/10 px-4 py-2 dark:border-blue-700/50 dark:from-blue-400/20 dark:to-purple-400/20">
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
              🛠️ 全能工具箱
            </span>
          </div>
          <h1 className="mb-4 bg-gradient-to-r from-gray-800 via-blue-600 to-purple-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl lg:text-5xl dark:from-gray-100 dark:via-blue-400 dark:to-purple-400">
            Sunrise 工具库
          </h1>
          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-gray-600 dark:text-gray-300">
            一站式解决您的日常开发需求，高效、优雅、强大
          </p>

          {/* Quick Stats */}
          <div className="mt-8 flex flex-wrap justify-center gap-4 text-sm text-gray-500 sm:gap-6 dark:text-gray-400">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500"></span>
              {categories.reduce((acc, cat) => acc + cat.items.length, 0)}+ 工具
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-blue-500"></span>
              持续更新
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-purple-500"></span>
              免费使用
            </div>
          </div>
        </div>

        {/* Categories Grid */}
        <div className="mx-auto max-w-7xl space-y-12">
          {categories.map((category, index) => (
            <div
              key={category.title}
              className="animate-on-scroll opacity-0"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Category Header */}
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-1 rounded-full bg-gradient-to-b from-blue-500 to-purple-500"></div>
                  <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                    {category.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-blue-200/50 bg-gradient-to-r from-blue-100 to-purple-100 px-3 py-1 text-xs font-medium text-blue-700 dark:border-blue-700/50 dark:from-blue-900/30 dark:to-purple-900/30 dark:text-blue-300">
                    {category.items.length} 个工具
                  </span>
                </div>
              </div>

              {/* Tools Grid */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {category.items.map((item) => (
                  <Card
                    key={item.path}
                    className="group cursor-pointer overflow-hidden rounded-xl border border-gray-200/60 bg-white/80 p-0 backdrop-blur-sm transition-all duration-300 hover:border-blue-300/50 hover:shadow-xl dark:border-gray-700/60 dark:bg-gray-800/80 dark:hover:border-blue-500/50 dark:hover:shadow-blue-500/20"
                    onClick={() => handleEnterTool(item.path)}
                  >
                    <div className="relative overflow-hidden">
                      {/* Hover gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/0 to-purple-500/0 transition-all duration-300 group-hover:from-blue-500/10 group-hover:to-purple-500/10 dark:group-hover:from-blue-400/20 dark:group-hover:to-purple-400/20"></div>

                      <CardHeader className="relative z-10 p-5 pb-4">
                        <div className="mb-2 flex items-start justify-between">
                          <CardTitle className="text-base font-bold text-gray-800 transition-colors duration-200 group-hover:text-blue-600 dark:text-gray-100 dark:group-hover:text-blue-400">
                            {item.title}
                          </CardTitle>
                          <span className="translate-x-2 transform text-lg opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
                            →
                          </span>
                        </div>
                        <CardDescription className="line-clamp-2 min-h-[2.5em] text-xs leading-relaxed text-gray-500 group-hover:text-gray-600 dark:text-gray-400 dark:group-hover:text-gray-300">
                          {item.description}
                        </CardDescription>
                      </CardHeader>

                      {/* Decorative bottom bar */}
                      <div className="h-0.5 bg-gradient-to-r from-transparent via-blue-200/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 dark:via-blue-700/50"></div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Note */}
        <div
          className="animate-on-scroll mx-auto mt-16 max-w-7xl text-center text-sm text-gray-500 opacity-0 dark:text-gray-400"
          style={{ animationDelay: `${categories.length * 100}ms` }}
        >
          <p>✨ 更多实用工具持续开发中...</p>
        </div>
      </div>
    </main>
  )
}
