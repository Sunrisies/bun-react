import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ReactNode } from "react"
import { BackButton } from "./BackButton"
import { InfoTooltip } from "./InfoTooltip"

interface ToolPageProps {
  title: string
  description?: string
  actions?: ReactNode
  children: ReactNode
  maxWidth?: string
}

export function ToolPage({ title, description, actions, children, maxWidth }: ToolPageProps) {
  return (
    <div className="min-h-[calc(100dvh-4.2rem)] bg-transparent p-2 sm:p-4 lg:h-[calc(100vh-4.2rem)] lg:p-6">
      <Card
        className={`mx-auto flex h-full min-h-full w-full flex-col overflow-hidden rounded-2xl shadow-lg ${
          maxWidth || "max-w-5xl"
        }`}
      >
        <CardHeader className="flex-shrink-0 border-b px-3 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex min-w-0 items-center gap-2 text-lg font-bold text-gray-800 sm:gap-3 sm:text-xl">
              <span className="truncate">{title}</span>
              {description && <InfoTooltip content={description} />}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              {actions}
              <BackButton />
            </div>
          </div>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 lg:overflow-y-auto">
          {children}
        </CardContent>
      </Card>
    </div>
  )
}
