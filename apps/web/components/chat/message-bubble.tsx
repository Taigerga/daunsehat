import type { AnalysisDto } from "@workspace/shared"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"

type Props = {
  role: "USER" | "ASSISTANT" | "SYSTEM"
  content: string
  analysis?: AnalysisDto | null
}

export function MessageBubble({ role, content, analysis }: Props) {
  const isUser = role === "USER"
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] space-y-2", isUser ? "items-end" : "items-start")}>
        {analysis ? (
          <Card className="border-border bg-card/80">
            <CardContent className="space-y-1 p-3 text-sm">
              <p className="font-medium">{analysis.disease?.nameId ?? (analysis.abstained ? "Tidak yakin" : "Hasil analisis")}</p>
              <div className="flex items-center gap-2">
                <Badge variant={analysis.abstained ? "outline" : "secondary"} className="rounded-full">
                  {analysis.abstained ? "Tidak yakin" : `${Math.round(analysis.probability * 100)}%`}
                </Badge>
                {analysis.disease?.plant?.nameId ? <span className="text-xs text-muted-foreground">{analysis.disease.plant.nameId}</span> : null}
              </div>
            </CardContent>
          </Card>
        ) : null}
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
            isUser ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted text-foreground rounded-bl-sm",
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{content}</p>
          ) : (
            <div className="prose prose-sm max-w-none prose-p:my-1 prose-li:my-0 prose-headings:font-heading prose-strong:text-foreground">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
