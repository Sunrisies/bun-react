import type { ReactNode } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BackButton } from "@/components/BackButton"

interface FileToolShellProps {
  title: string
  children: ReactNode
  actions?: ReactNode
  footer?: ReactNode
  className?: string
}

/** Shared responsive shell for file-processing tools. */
export function FileToolShell({
  title,
  children,
  actions,
  footer,
  className = "",
}: FileToolShellProps) {
  return (
    <div className="min-h-[calc(100dvh-4.2rem)] bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100 p-2 sm:p-4 lg:h-[calc(100vh-4.2rem)] lg:min-h-0 lg:p-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <Card
        className={`mx-auto flex min-h-full w-full max-w-6xl flex-col overflow-hidden rounded-2xl shadow-xl ${className}`}
      >
        <CardHeader className="flex-shrink-0 border-b px-3 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg font-bold text-gray-800 sm:text-2xl dark:text-gray-100">
              {title}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              {actions}
              <BackButton />
            </div>
          </div>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-visible p-3 sm:p-6 lg:overflow-y-auto">
          {children}
        </CardContent>
        {footer && (
          <div className="bg-background/95 sticky bottom-0 z-10 border-t p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:px-6">
            {footer}
          </div>
        )}
      </Card>
    </div>
  )
}

export function FileDropArea({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={`min-h-32 touch-manipulation rounded-xl border-2 border-dashed p-5 text-center transition-colors hover:border-blue-300 sm:min-h-40 sm:p-8 ${props.className ?? ""}`}
    >
      {children}
    </div>
  )
}
