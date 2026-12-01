"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Textarea } from "@workspace/ui/components/textarea"
import { apiClient } from "@/lib/api-client"

type Disease = { id: string; nameId: string; description: string; symptoms: string; causes: string; prevention: string; treatment: string }

export default function AdminKnowledgePage() {
  const [diseases, setDiseases] = useState<Disease[]>([])
  const [selected, setSelected] = useState<Disease | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/diseases?limit=50`, { credentials: "include" })
      const body = await res.json()
      if (body?.success) setDiseases(body.data ?? [])
    } catch {}
  }, [])

  useEffect(() => { void load() }, [load])

  async function save() {
    if (!selected) return
    setSaving(true)
    try {
      await apiClient(`/admin/diseases/${selected.id}`, { method: "PUT", body: JSON.stringify({
        nameId: selected.nameId, description: selected.description, symptoms: selected.symptoms,
        causes: selected.causes, prevention: selected.prevention, treatment: selected.treatment,
      }) })
      toast.success("Knowledge diperbarui.")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Knowledge base</h1>
        <p className="text-sm text-muted-foreground">Edit deskripsi, gejala, penyebab, pencegahan, dan penanganan penyakit.</p>
      </section>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card><CardContent className="p-2"><div className="max-h-[60vh] overflow-auto">
          {diseases.map((d) => (
            <button key={d.id} type="button" className={`block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted ${selected?.id === d.id ? "bg-primary/10 text-primary" : ""}`} onClick={() => setSelected({ ...d })}>{d.nameId}</button>
          ))}
        </div></CardContent></Card>

        <Card>
          <CardHeader><CardTitle>{selected?.nameId ?? "Pilih penyakit"}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {selected ? (
              <>
                {(["description", "symptoms", "causes", "prevention", "treatment"] as const).map((field) => (
                  <label key={field} className="block space-y-1 text-sm">
                    <span className="capitalize">{field}</span>
                    <Textarea value={selected[field] ?? ""} onChange={(e) => setSelected({ ...selected, [field]: e.target.value })} rows={3} />
                  </label>
                ))}
                <Button className="rounded-full" onClick={save} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button>
              </>
            ) : <p className="text-sm text-muted-foreground">Pilih penyakit dari daftar untuk mulai mengedit.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
