"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import type { AnalysisDto, DiseaseSummary } from "@workspace/shared"

import { ExplainPanel } from "@/components/analysis/explain-panel"
import { FeedbackDialog } from "@/components/analysis/feedback-dialog"
import { ResultCard } from "@/components/analysis/result-card"
import { Uploader } from "@/components/analysis/uploader"
import { apiClient } from "@/lib/api-client"
import { postSse } from "@/lib/sse"

export default function AnalisisPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<AnalysisDto | null>(null)

  const [explainText, setExplainText] = useState("")
  const [explainLoading, setExplainLoading] = useState(false)
  const [explainError, setExplainError] = useState<string | null>(null)
  const [explainReady, setExplainReady] = useState(false)

  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const [diseases, setDiseases] = useState<DiseaseSummary[]>([])
  const [continueLoading, setContinueLoading] = useState(false)

  async function submitAnalysis() {
    if (!file) return
    setLoading(true)
    setExplainText("")
    setExplainError(null)
    setExplainReady(false)
    try {
      const form = new FormData()
      form.append("image", file)
      const data = await apiClient<AnalysisDto>("/analyses", { method: "POST", body: form })
      setAnalysis(data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menganalisis gambar.")
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setFile(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setAnalysis(null)
    setExplainText("")
    setExplainError(null)
    setExplainReady(false)
  }

  async function explain() {
    if (!analysis) return
    setExplainLoading(true)
    setExplainError(null)
    setExplainReady(false)
    setExplainText("")
    try {
      await postSse(`/analyses/${analysis.id}/explain`, {}, {
        onDelta: (text) => setExplainText((prev) => prev + text),
        onDone: () => {
          setExplainReady(true)
        },
        onError: (err) => {
          setExplainError(err.message || "Layanan AI sedang tidak tersedia. Coba lagi.")
        },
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
      const conv = await apiClient<{ id: string }>("/conversations", {
        method: "POST",
        body: JSON.stringify({ analysisId: analysis.id }),
      })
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
      await apiClient(`/analyses/${analysis.id}/feedback`, {
        method: "POST",
        body: JSON.stringify({ feedback: "CORRECT" }),
      })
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
        // fallback: try without limit param format
        try {
          const data = await apiClient<DiseaseSummary[]>("/diseases")
          setDiseases(Array.isArray(data) ? data : [])
        } catch {
          setDiseases([])
        }
      }
    }
  }

  async function submitFeedbackWrong(classIndex: number) {
    if (!analysis) return
    setFeedbackLoading(true)
    try {
      await apiClient(`/analyses/${analysis.id}/feedback`, {
        method: "POST",
        body: JSON.stringify({ feedback: "WRONG", feedbackClassIndex: classIndex }),
      })
      toast.success("Terima kasih atas feedback Anda.")
      setFeedbackOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengirim feedback.")
    } finally {
      setFeedbackLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Analisis daun</h1>
        <p className="text-sm text-muted-foreground">
          Unggah foto daun untuk melihat prediksi model, Grad-CAM, dan penjelasan AI.
        </p>
      </section>

      {!analysis ? (
        <Uploader
          file={file}
          previewUrl={previewUrl}
          onFileChange={(f, url) => {
            setFile(f)
            setPreviewUrl(url)
          }}
          onSubmit={submitAnalysis}
          loading={loading}
        />
      ) : (
        <div className="space-y-4">
          <ResultCard
            analysis={analysis}
            onExplain={explain}
            explainLoading={explainLoading}
            explainReady={explainReady}
            onContinueChat={continueChat}
            continueLoading={continueLoading}
            onFeedbackCorrect={submitFeedbackCorrect}
            onFeedbackWrong={openFeedbackWrong}
            onReset={reset}
          />
          <ExplainPanel text={explainText} loading={explainLoading} error={explainError} onRetry={explain} />
          <FeedbackDialog
            open={feedbackOpen}
            onOpenChange={setFeedbackOpen}
            diseases={diseases}
            onSubmit={submitFeedbackWrong}
            loading={feedbackLoading}
          />
        </div>
      )}
    </div>
  )
}
