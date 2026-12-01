"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"

import type { AnalysisDto } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

import { apiClient } from "@/lib/api-client"

export default function CetakAnalisisPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id
  const [analysis, setAnalysis] = useState<AnalysisDto | null>(null)

  useEffect(() => {
    if (!id) return
    apiClient<AnalysisDto>(`/analyses/${id}`)
      .then(setAnalysis)
      .catch(() => setAnalysis(null))
  }, [id])

  useEffect(() => {
    if (analysis) {
      const timer = setTimeout(() => window.print(), 300)
      return () => clearTimeout(timer)
    }
  }, [analysis])

  if (!analysis) return <div className="p-6 text-sm text-muted-foreground">Memuat hasil analisis...</div>

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6 print:p-0">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <h1 className="font-heading text-2xl font-semibold">Cetak hasil analisis</h1>
        <Button className="rounded-full" onClick={() => window.print()}>Cetak</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{analysis.disease?.nameId ?? (analysis.abstained ? "Tidak yakin" : "Hasil analisis")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><span className="font-medium">Tanaman:</span> {analysis.disease?.plant?.nameId ?? "-"}</p>
          <p><span className="font-medium">Keyakinan:</span> {Math.round(analysis.probability * 100)}%</p>
          <p><span className="font-medium">Status:</span> {analysis.abstained ? "Tidak yakin" : analysis.disease?.isHealthy ? "Sehat" : "Terdeteksi"}</p>
          <p><span className="font-medium">Waktu:</span> {new Date(analysis.createdAt).toLocaleString("id-ID")}</p>
          <p><span className="font-medium">Model:</span> {analysis.modelVersion}</p>
        </CardContent>
      </Card>
    </div>
  )
}
