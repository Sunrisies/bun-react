import { Info } from "lucide-react"

interface InfoTooltipProps {
  content: string
}

export function InfoTooltip({ content }: InfoTooltipProps) {
  return (
    <div className="group relative inline-block">
      <div className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-blue-100 text-blue-600 transition-colors hover:bg-blue-200">
        <Info className="h-4 w-4" />
      </div>
      <div className="invisible absolute top-full left-1/2 z-50 mt-2 w-72 -translate-x-1/2 transform rounded-lg border border-gray-200 bg-white p-3 opacity-0 shadow-lg transition-all duration-200 group-hover:visible group-hover:opacity-100">
        <div className="absolute top-0 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 transform border-t border-l border-gray-200 bg-white" />
        <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-600">{content}</div>
      </div>
    </div>
  )
}
