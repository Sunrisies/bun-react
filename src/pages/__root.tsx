import { ModeToggle } from "@/components/mode-toggle"
import { Button } from "@/components/ui/button"
import { useDynamicGrid } from "@/hooks/useDynamicGrid"
import { createRootRoute, Outlet, useNavigate } from "@tanstack/react-router"
import { TanStackRouterDevtools } from "@tanstack/router-devtools"
import { Info } from "lucide-react"
import { useEffect } from "react"

export const Route = createRootRoute({
  component: Root,
})
function Root() {
  const navigate = useNavigate()

  // 使用hook的方式
  const { canvasRef } = useDynamicGrid({
    gridSize: 25,
    speed: 0.25,
    borderColor: "#64748b",
    directionChangeInterval: 3000,
    animate: true,
  })

  useEffect(() => {
    if (import.meta.env.PROD) {
      const script = document.createElement("script")
      script.src = "https://umami.sunrise1024.top/script.js"
      script.async = true
      script.defer = true
      script.crossOrigin = "anonymous" // 添加这一行
      script.setAttribute("data-website-id", "c25cfa97-82b1-4a9e-b8bf-c52222f0a8c8")
      document.head.appendChild(script)

      return () => {
        document.head.removeChild(script)
      }
    }
  }, [])

  return (
    <main className="flex min-h-screen flex-col">
      {/* Enhanced Canvas Background with gradient overlay */}
      <div className="fixed inset-0 overflow-hidden">
        <canvas ref={canvasRef} className="h-full w-full" style={{ display: "block" }} />
        {/* Gradient overlay for better readability */}
        <div className="pointer-events-none fixed inset-0 bg-gradient-to-br from-white/30 via-transparent to-white/20 dark:from-gray-900/40 dark:via-transparent dark:to-gray-900/20"></div>
        {/* Ambient glow effects */}
        <div className="animate-float-slow pointer-events-none fixed top-[-10%] right-[-5%] h-96 w-96 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-500/5"></div>
        <div className="animate-float-medium pointer-events-none fixed bottom-[-10%] left-[-5%] h-80 w-80 rounded-full bg-purple-400/10 blur-3xl dark:bg-purple-500/5"></div>
      </div>

      <header className="border-border bg-background sticky top-0 z-100 flex items-center border-b px-4 shadow-sm">
        <div className="container mx-auto flex max-w-[1440px] items-center justify-between">
          <h1 className="py-3 text-lg font-bold whitespace-nowrap sm:py-4 sm:text-2xl">
            sunrise工具库
          </h1>
          <div className="flex items-center gap-1 sm:gap-4">
            <ModeToggle></ModeToggle>
            <Button
              onClick={() => navigate({ to: "/about" })}
              variant="ghost"
              className="flex items-center gap-1 px-2 text-sm sm:gap-2 sm:px-4 sm:text-base"
            >
              <Info className="h-4 w-4" />
              关于项目
            </Button>
          </div>
        </div>
      </header>
      <div className="relative z-10 flex-1 overflow-x-hidden overflow-y-auto">
        <Outlet />
      </div>
      {import.meta.env.MODE === "development" && <TanStackRouterDevtools />}
    </main>
  )
}
