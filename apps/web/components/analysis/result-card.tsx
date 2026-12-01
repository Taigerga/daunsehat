"use client"

import Link from "next/link"

import type { AnalysisDto } from "@workspace/shared"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

import { CandidateList } from "./candidate-list"
import { ConfidenceBar } from "./confidence-bar"
import { GradcamSlider } from "./gradcam-slider"
import { KnowledgeCard } from "./knowledge-card"

function resolveUrl(url: string | null | undefined) {
  if (!url) return null
  if (url.startsWith("http")) return url
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
  const origin = base.replace(/\/api\/v1\/?$/, "")
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`
}

export function ResultCard({
  analysis,
  onExplain,
  explainLoading,
  explainReady,
  onContinueChat,
  continueLoading,
  onFeedbackCorrect,
  onFeedbackWrong,
  onReset,
}: {
  analysis: AnalysisDto
  onExplain: () => void
  explainLoading: boolean
  explainReady: boolean
  onContinueChat: () => void
  continueLoading: boolean
  onFeedbackCorrect: () => void
  onFeedbackWrong: () => void
  onReset: () => void
}) {
  const imageUrl = resolveUrl(analysis.imageUrl) ?? ""
  const heatmapUrl = resolveUrl(analysis.heatmapUrl)
  const diseaseName = analysis.disease?.nameId ?? (analysis.abstained ? "Tidak yakin" : "Hasil analisis")
  const plantName = analysis.disease?.plant?.nameId

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              {plantName ? <p className="font-mono text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase">{plantName}</p> : null}
              <CardTitle className="font-heading text-2xl">{diseaseName}</CardTitle>
            </div>
            <Badge variant={analysis.abstained ? "outline" : "secondary"} className="rounded-full">
              {analysis.abstained ? "Tidak yakin" : analysis.disease?.isHealthy ? "Sehat" : "Terdeteksi"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-0">
          {analysis.abstained ? (
            <Alert>
              <AlertDescription>
                Model tidak yakin dengan foto ini. Coba ambil foto ulang dengan pencahayaan cukup dan daun memenuhi bingkai.
              </AlertDescription>
            </Alert>
          ) : null}

          <ConfidenceBar probability={analysis.probability} />
          <GradcamSlider imageUrl={imageUrl} heatmapUrl={heatmapUrl} />
          <CandidateList candidates={analysis.top3} />

          <div className="flex flex-wrap gap-2">
            <Button className="rounded-full" onClick={onExplain} disabled={explainLoading}>
              {explainLoading ? "Menjelaskan..." : "Jelaskan lebih lanjut"}
            </Button>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={onContinueChat}
              disabled={!explainReady || continueLoading}
            >
              {continueLoading ? "Membuka chat..." : "Lanjutkan di chat"}
            </Button>
            <Button variant="outline" className="rounded-full" onClick={onFeedbackCorrect}>Benar</Button>
            <Button variant="outline" className="rounded-full" onClick={onFeedbackWrong}>Salah</Button>
            <Button variant="ghost" className="rounded-full" onClick={onReset}>Analisis foto lain</Button>
            <Link href={`/dashboard/analisis/${analysis.id}/cetak`} className="inline-flex">
              <Button variant="ghost" className="rounded-full" type="button">Unduh/cetak</Button>
            </Link>
            <Link href="/dashboard/riwayat" className="inline-flex">
              <Button variant="ghost" className="rounded-full" type="button">Lihat di riwayat</Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {!analysis.abstained ? <KnowledgeCard disease={analysis.disease} /> : null}
    </div>
  )
}
