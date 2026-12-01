"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table"
import { apiClient } from "@/lib/api-client"

type ModelVersion = { id: string; version: string; isActive: boolean; numClasses: number; createdAt: string; note?: string | null }

export default function AdminModelPage() {
  const [models, setModels] = useState<ModelVersion[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [classNames, setClassNames] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/admin/models`, { credentials: "include" })
      const body = await res.json()
      if (body?.success) setModels(body.data ?? [])
    } catch {}
  }, [])

  useEffect(() => { void load() }, [load])

  async function activate(id: string) {
    try {
      await apiClient(`/admin/models/${id}/activate`, { method: "POST" })
      toast.success("Model diaktifkan.")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengaktifkan model.")
    }
  }

  async function upload() {
    if (!file || !classNames) { toast.error("File model .pt dan class_names.json wajib dipilih."); return }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("classNames", await classNames.text())
      await apiClient("/admin/models", { method: "POST", body: fd })
      toast.success("Model berhasil diunggah dan diaktifkan.")
      setFile(null); setClassNames(null)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunggah model.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Model</h1>
        <p className="text-sm text-muted-foreground">Kelola versi model dan aktivasi.</p>
      </section>

      <Card>
        <CardHeader><CardTitle>Upload model baru</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm"><span>File model (.pt)</span><Input type="file" accept=".pt" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
            <label className="space-y-1 text-sm"><span>class_names.json</span><Input type="file" accept=".json,application/json" onChange={(e) => setClassNames(e.target.files?.[0] ?? null)} /></label>
          </div>
          <Button className="rounded-full" onClick={upload} disabled={uploading}>{uploading ? "Mengunggah..." : "Upload & aktifkan"}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Versi model</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Versi</TableHead><TableHead>Kelas</TableHead><TableHead>Status</TableHead><TableHead>Dibuat</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
            <TableBody>
              {models.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-mono text-xs">{m.version}</TableCell>
                  <TableCell>{m.numClasses}</TableCell>
                  <TableCell><Badge variant={m.isActive ? "secondary" : "outline"} className="rounded-full">{m.isActive ? "Aktif" : "Nonaktif"}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{new Date(m.createdAt).toLocaleString("id-ID")}</TableCell>
                  <TableCell className="text-right"><Button size="sm" variant="outline" className="rounded-full" disabled={m.isActive} onClick={() => activate(m.id)}>Aktifkan</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
