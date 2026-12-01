"use client"

import { useEffect, useRef, useState } from "react"
import { ImageUpIcon } from "lucide-react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

const MAX_BYTES = 8 * 1024 * 1024
const ALLOWED = ["image/jpeg", "image/png", "image/webp"]

type Props = {
  file: File | null
  previewUrl: string | null
  onFileChange: (file: File | null, previewUrl: string | null) => void
  onSubmit: () => void
  loading: boolean
}

export function Uploader({ file, previewUrl, onFileChange, onSubmit, loading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const previewRef = useRef<string | null>(null)

  useEffect(() => {
    previewRef.current = previewUrl
  }, [previewUrl])

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    }
  }, [])

  function applyFile(next: File | null) {
    setError(null)
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current)
      previewRef.current = null
    }
    if (!next) {
      onFileChange(null, null)
      return
    }
    if (!ALLOWED.includes(next.type)) {
      setError("Format file harus JPG, PNG, atau WEBP.")
      onFileChange(null, null)
      return
    }
    if (next.size > MAX_BYTES) {
      setError("Ukuran file maksimal 8 MB.")
      onFileChange(null, null)
      return
    }
    const url = URL.createObjectURL(next)
    previewRef.current = url
    onFileChange(next, url)
  }

  return (
    <div className="space-y-4">
      <div
        data-drag-over={dragOver ? "true" : "false"}
        className={cn(
          "rounded-2xl border border-dashed p-6 text-center transition-colors",
          dragOver ? "border-primary bg-primary/5" : "border-border bg-card/40",
        )}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          applyFile(e.dataTransfer.files?.[0] ?? null)
        }}
      >
        {previewUrl ? (
          <img src={previewUrl} alt="Pratinjau daun" className="mx-auto max-h-72 rounded-xl object-contain" />
        ) : (
          <div className="space-y-2 py-8">
            <ImageUpIcon className="mx-auto size-8 text-muted-foreground" />
            <p className="font-medium">Seret foto daun ke sini</p>
            <p className="text-sm text-muted-foreground">JPG, PNG, atau WEBP, maksimal 8 MB.</p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="outline" className="rounded-full" onClick={() => inputRef.current?.click()}>
            Pilih foto
          </Button>
          {file ? (
            <Button type="button" className="rounded-full" onClick={onSubmit} disabled={loading}>
              {loading ? "Menganalisis..." : "Analisis"}
            </Button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(e) => applyFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
