"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { apiClient } from "@/lib/api-client"

type AiSettings = { model: string; systemPrompt: string; maxTokens: number; dailyQuota: number; analysisDailyQuota: number }

export default function AdminAiPage() {
  const [settings, setSettings] = useState<AiSettings | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { apiClient<AiSettings>("/admin/ai-settings").then(setSettings).catch(() => {}) }, [])

  async function save() {
    if (!settings) return
    setSaving(true)
    try {
      const updated = await apiClient<AiSettings>("/admin/ai-settings", { method: "PUT", body: JSON.stringify(settings) })
      setSettings(updated)
      toast.success("Pengaturan AI disimpan.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan pengaturan AI.")
    } finally {
      setSaving(false)
    }
  }

  if (!settings) return <p className="text-sm text-muted-foreground">Memuat pengaturan AI...</p>

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Pengaturan AI</h1>
        <p className="text-sm text-muted-foreground">Atur model, prompt sistem, dan kuota AI.</p>
      </section>
      <Card>
        <CardHeader><CardTitle>Konfigurasi</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Field><FieldLabel htmlFor="ai-model">Model</FieldLabel><Input id="ai-model" value={settings.model} onChange={(e) => setSettings({ ...settings, model: e.target.value })} /></Field>
          <Field><FieldLabel htmlFor="ai-prompt">System prompt</FieldLabel><Textarea id="ai-prompt" rows={6} value={settings.systemPrompt} onChange={(e) => setSettings({ ...settings, systemPrompt: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field><FieldLabel htmlFor="ai-max">Max tokens</FieldLabel><Input id="ai-max" type="number" value={settings.maxTokens} onChange={(e) => setSettings({ ...settings, maxTokens: Number(e.target.value) })} /></Field>
            <Field><FieldLabel htmlFor="ai-daily">Kuota chat/hari</FieldLabel><Input id="ai-daily" type="number" value={settings.dailyQuota} onChange={(e) => setSettings({ ...settings, dailyQuota: Number(e.target.value) })} /></Field>
            <Field><FieldLabel htmlFor="ai-analysis">Kuota analisis/hari</FieldLabel><Input id="ai-analysis" type="number" value={settings.analysisDailyQuota} onChange={(e) => setSettings({ ...settings, analysisDailyQuota: Number(e.target.value) })} /></Field>
          </div>
          <Button className="rounded-full" onClick={save} disabled={saving}>{saving ? "Menyimpan..." : "Simpan pengaturan"}</Button>
        </CardContent>
      </Card>
    </div>
  )
}
