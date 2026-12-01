"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"
import { toast } from "sonner"

import type { AnalysisDto, DiseaseSummary } from "@workspace/shared"

import { ExplainPanel } from "@/components/analysis/explain-panel"
import { FeedbackDialog } from "@/components/analysis/feedback-dialog"
import { ResultCard } from "@/components/analysis/result-card"
import { apiClient } from "@/lib/api-client"
import { postSse } from "@/lib/sse"

export default function RiwayatDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = params?.id
  const [analysis, setAnalysis] = useState<AnalysisDto | null>(null)
  const [explainText, setExplainText] = useState("")
  const [explainLoading, setExplainLoading] = useState(false)
  const [explainError, setExplainError] = useState<string | null>(null)
  const [explainReady, setExplainReady] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [diseases, setDiseases] = useState<DiseaseSummary[]>([])
  const [continueLoading, setContinueLoading] = useState(false)

  useEffect(() => {
    if (!id) return
    apiClient<AnalysisDto>(`/analyses/${id}`).then(setAnalysis).catch(() => setAnalysis(null))
  }, [id])

  async function explain() {
    if (!analysis) return
    setExplainLoading(true)
    setExplainError(null)
    setExplainReady(false)
    setExplainText("")
    try {
      await postSse(`/analyses/${analysis.id}/explain`, {}, {
        onDelta: (text) => setExplainText((p) => p + text),
        onDone: () => setExplainReady(true),
        onError: (err) => setExplainError(err.message || "Layanan AI sedang tidak tersedia. Coba lagi."),
      })
    } catch (error) {
      setExplainError(error instanceof Error ? error.message : "Layanan AI sedang tidak tersedia. Coba lagi.")
    } finally {
      setExplainLoading(false)
    }
  }

  async function continueChat() {
    if (!analysis) return
    setContinueLoading(true)
    try {
      const conv = await apiClient<{ id: string }>("/conversations", { method: "POST", body: JSON.stringify({ analysisId: analysis.id }) })
      router.push(`/dashboard/chat/${conv.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuka chat.")
    } finally {
      setContinueLoading(false)
    }
  }

  async function submitFeedbackCorrect() {
    if (!analysis) return
    try {
      await apiClient(`/analyses/${analysis.id}/feedback`, { method: "POST", body: JSON.stringify({ feedback: "CORRECT" }) })
      toast.success("Terima kasih atas feedback Anda.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengirim feedback.")
    }
  }

  async function openFeedbackWrong() {
    if (!analysis) return
    setFeedbackOpen(true)
    if (diseases.length === 0) {
      try {
        const data = await apiClient<DiseaseSummary[]>("/diseases?limit=50")
        setDiseases(data)
      } catch {
        setDiseases([])
      }
    }
  }

  async function submitFeedbackWrong(classIndex: number) {
    if (!analysis) return
    setFeedbackLoading(true)
    try {
      await apiClient(`/analyses/${analysis.id}/feedback`, { method: "POST", body: JSON.stringify({ feedback: "WRONG", feedbackClassIndex: classIndex }) })
      toast.success("Terima kasih atas feedback Anda.")
      setFeedbackOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengirim feedback.")
    } finally {
      setFeedbackLoading(false)
    }
  }

  if (!analysis) return <p className="text-sm text-muted-foreground">Memuat detail analisis...</p>

  return (
    <div className="space-y-4">
      <Link href="/dashboard/riwayat" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" /> Kembali ke riwayat
      </Link>
      <ResultCard
        analysis={analysis}
        onExplain={explain}
        explainLoading={explainLoading}
        explainReady={explainReady}
        onContinueChat={continueChat}
        continueLoading={continueLoading}
        onFeedbackCorrect={submitFeedbackCorrect}
        onFeedbackWrong={openFeedbackWrong}
        onReset={() => router.push("/dashboard/analisis")}
      />
      <ExplainPanel text={explainText} loading={explainLoading} error={explainError} onRetry={explain} />
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} diseases={diseases} onSubmit={submitFeedbackWrong} loading={feedbackLoading} />
    </div>
  )
}
