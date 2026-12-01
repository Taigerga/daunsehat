"use client"

import { useEffect, useState } from "react"

import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

type Health = { database: "up" | "down"; mlService: "up" | "down"; ai: "up" | "down"; device: string }

export default function AdminHealthPage() {
  const [health, setHealth] = useState<Health | null>(null)

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/admin/health`, { credentials: "include" })
      .then((r) => r.json())
      .then((b) => { if (b?.success) setHealth(b.data) })
      .catch(() => {})
  }, [])

  const items = [
    { label: "Database", value: health?.database },
    { label: "ML Service", value: health?.mlService },
    { label: "AI (9Router)", value: health?.ai },
  ]

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Kesehatan sistem</h1>
        <p className="text-sm text-muted-foreground">Status layanan penting DaunSehat.</p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <Card key={item.label}>
            <CardHeader><CardTitle className="text-sm text-muted-foreground">{item.label}</CardTitle></CardHeader>
            <CardContent><Badge variant={item.value === "up" ? "secondary" : "outline"} className="rounded-full">{item.value ?? "-"}</Badge></CardContent>
          </Card>
        ))}
        <Card>
          <CardHeader><CardTitle className="text-sm text-muted-foreground">Device ML</CardTitle></CardHeader>
          <CardContent><p className="font-heading text-2xl font-semibold">{health?.device ?? "-"}</p></CardContent>
        </Card>
      </div>
    </div>
  )
}
