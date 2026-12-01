"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table"
import { apiClient } from "@/lib/api-client"

type AdminAnalysis = {
  id: string
  createdAt: string
  probability: number
  abstained: boolean
  needsReview: boolean
  user: { name: string; email: string }
  disease: { nameId: string } | null
}

export default function AdminAnalysesPage() {
  const [items, setItems] = useState<AdminAnalysis[]>([])

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/admin/analyses?limit=50`, { credentials: "include" })
      const body = await res.json()
      if (body?.success) setItems(body.data ?? [])
    } catch {}
  }, [])

  useEffect(() => { void load() }, [load])

  async function toggleReview(item: AdminAnalysis) {
    try {
      await apiClient(`/admin/analyses/${item.id}/review`, { method: "PATCH", body: JSON.stringify({ needsReview: !item.needsReview }) })
      toast.success("Status review diperbarui.")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui review.")
    }
  }

  async function exportCsv() {
    const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
    window.open(`${base}/admin/analyses/export`, "_blank")
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Analisis</h1>
          <p className="text-sm text-muted-foreground">Pantau analisis pengguna dan tandai untuk review.</p>
        </div>
        <Button variant="outline" className="rounded-full" onClick={exportCsv}>Export CSV</Button>
      </section>
      <Card>
        <CardHeader><CardTitle>Daftar analisis</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Waktu</TableHead><TableHead>Pengguna</TableHead><TableHead>Hasil</TableHead><TableHead>Keyakinan</TableHead><TableHead>Review</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-muted-foreground">{new Date(item.createdAt).toLocaleString("id-ID")}</TableCell>
                  <TableCell>{item.user?.name ?? "-"}</TableCell>
                  <TableCell>{item.disease?.nameId ?? (item.abstained ? "Tidak yakin" : "-")}</TableCell>
                  <TableCell className="font-mono">{Math.round(item.probability * 100)}%</TableCell>
                  <TableCell><Badge variant={item.needsReview ? "outline" : "secondary"} className="rounded-full">{item.needsReview ? "Perlu review" : "OK"}</Badge></TableCell>
                  <TableCell className="text-right"><Button size="sm" variant="outline" className="rounded-full" onClick={() => toggleReview(item)}>{item.needsReview ? "Tandai OK" : "Tandai review"}</Button></TableCell>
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
