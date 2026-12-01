"use client"

import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"

export function ExplainPanel({
  text,
  loading,
  error,
  onRetry,
}: {
  text: string
  loading: boolean
  error: string | null
  onRetry: () => void
}) {
  if (!loading && !text && !error) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-xl">Penjelasan AI</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        {loading && !text ? <Skeleton className="h-20 w-full" /> : null}
        {text ? (
          <div className="prose prose-sm max-w-none text-foreground prose-headings:font-heading prose-p:text-muted-foreground prose-li:text-muted-foreground prose-strong:text-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
          </div>
        ) : null}
        {error ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button variant="outline" size="sm" className="rounded-full" onClick={onRetry}>Coba lagi</Button>
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  )
}
