"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import type { AnalysisDto, PaginationMeta } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { HistoryTable } from "@/components/analysis/history-table"
import { apiClient } from "@/lib/api-client"

type Filter = "all" | "abstain" | "detected"

export default function RiwayatPage() {
  const [items, setItems] = useState<AnalysisDto[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<Filter>("all")
  const [loading, setLoading] = useState(true)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" })
      if (filter === "abstain") params.set("abstained", "true")
      if (filter === "detected") params.set("abstained", "false")
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/analyses?${params.toString()}`, {
        credentials: "include",
      })
      const body = await res.json()
      if (body?.success) {
        setItems(body.data ?? [])
        setMeta(body.meta ?? null)
      } else {
        setItems([])
      }
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [filter, page])

  useEffect(() => {
    void load()
  }, [load])

  async function confirmDelete() {
    if (!deleteId) return
    try {
      await apiClient(`/analyses/${deleteId}`, { method: "DELETE" })
      toast.success("Analisis dihapus.")
      setDeleteId(null)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus analisis.")
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Riwayat analisis</h1>
        <p className="text-sm text-muted-foreground">Lihat kembali analisis daun yang pernah Anda simpan.</p>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button variant={filter === "all" ? "default" : "outline"} className="rounded-full" onClick={() => { setPage(1); setFilter("all") }}>Semua</Button>
        <Button variant={filter === "detected" ? "default" : "outline"} className="rounded-full" onClick={() => { setPage(1); setFilter("detected") }}>Terdeteksi</Button>
        <Button variant={filter === "abstain" ? "default" : "outline"} className="rounded-full" onClick={() => { setPage(1); setFilter("abstain") }}>Tidak yakin</Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat riwayat...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="font-medium">Belum ada analisis</p>
          <p className="mt-1 text-sm text-muted-foreground">Hasil analisis Anda akan muncul di sini.</p>
        </div>
      ) : (
        <HistoryTable items={items} onDelete={setDeleteId} />
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" className="rounded-full" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Sebelumnya</Button>
          <span className="text-sm text-muted-foreground">Halaman {meta.page} / {meta.totalPages}</span>
          <Button variant="outline" size="sm" className="rounded-full" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Berikutnya</Button>
        </div>
      ) : null}

      <Dialog open={Boolean(deleteId)} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus analisis?</DialogTitle>
            <DialogDescription>Tindakan ini tidak dapat dibatalkan.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setDeleteId(null)}>Batal</Button>
            <Button variant="destructive" className="rounded-full" onClick={confirmDelete}>Konfirmasi hapus</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
