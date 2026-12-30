import { ToolPage } from "@/components/tool-page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCopy } from "@/hooks"
import { createFileRoute } from "@tanstack/react-router"
import { Copy, Link } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

export const Route = createFileRoute("/urlParser")({
  component: UrlParser,
})

function UrlParser() {
  const { copy } = useCopy()
  const [url, setUrl] = useState("")

  const parsed = useMemo(() => {
    if (!url.trim()) return null
    try {
      let urlObj: URL
      try {
        urlObj = new URL(url)
      } catch {
        urlObj = new URL(`https://${url}`)
      }

      const params: Record<string, string[]> = {}
      urlObj.searchParams.forEach((value, key) => {
        if (!params[key]) params[key] = []
        params[key].push(value)
      })

      return {
        protocol: urlObj.protocol.replace(":", ""),
        hostname: urlObj.hostname,
        port:
          urlObj.port ||
          (urlObj.protocol === "https:" ? "443" : urlObj.protocol === "http:" ? "80" : ""),
        pathname: urlObj.pathname,
        search: urlObj.search,
        hash: urlObj.hash,
        host: urlObj.host,
        origin: urlObj.origin,
        params,
      }
    } catch {
      return null
    }
  }, [url])

  const loadSample = () => {
    setUrl("https://user:pass@example.com:8080/path/to/page?name=value&foo=bar#section")
    toast.success("示例已加载")
  }

  const parts = [
    { label: "协议 (Protocol)", key: "protocol" },
    { label: "主机名 (Hostname)", key: "hostname" },
    { label: "端口 (Port)", key: "port" },
    { label: "路径 (Path)", key: "pathname" },
    { label: "查询 (Query)", key: "search" },
    { label: "哈希 (Hash)", key: "hash" },
    { label: "主机 (Host)", key: "host" },
    { label: "来源 (Origin)", key: "origin" },
  ]

  return (
    <ToolPage
      title="URL 解析器"
      description="解析 URL 的各个组成部分，包括协议、主机、路径、查询参数等。"
      actions={
        <Button onClick={loadSample} variant="outline" size="sm">
          示例
        </Button>
      }
    >
      <div className="flex h-full flex-col gap-4">
        <div className="flex flex-shrink-0 gap-2">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="输入 URL，如 https://example.com/path?query=value"
            className="flex-1 font-mono"
          />
        </div>

        {parsed ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex min-h-0 flex-col gap-2 overflow-y-auto pr-1">
              {parts.map((part) => {
                const value = parsed[part.key as keyof typeof parsed] as string
                return (
                  <div
                    key={part.key}
                    className="group flex items-center justify-between rounded-lg bg-gray-50 p-3 hover:bg-gray-100"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-gray-500">{part.label}</div>
                      <div className="truncate font-mono text-sm">
                        {value || <span className="text-gray-400">空</span>}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 flex-shrink-0 p-0 opacity-0 group-hover:opacity-100"
                      onClick={() => copy(value, part.label)}
                      disabled={!value}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                )
              })}
            </div>

            <div className="flex min-h-0 flex-col rounded-lg border">
              <div className="flex-shrink-0 border-b bg-gray-50 px-3 py-2">
                <span className="text-sm font-medium">查询参数 (Query Params)</span>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {Object.keys(parsed.params).length > 0 ? (
                  <div className="space-y-2">
                    {Object.entries(parsed.params).map(([key, values]) => (
                      <div key={key} className="rounded bg-gray-50 p-2">
                        <div className="text-xs font-medium text-blue-600">{key}</div>
                        {values.map((v, i) => (
                          <div key={i} className="mt-1 font-mono text-xs text-gray-700">
                            {v}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-4 text-center text-sm text-gray-400">无查询参数</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-gray-400">
            <div className="text-center">
              <Link className="mx-auto mb-3 h-12 w-12 opacity-30" />
              <p>输入 URL 进行解析</p>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
