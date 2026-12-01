"use client"

import { useEffect, useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { apiClient } from "@/lib/api-client"

type Stats = {
  totalUsers: number
  totalAnalyses: number
  abstainRate: number
  analysesPerDay: { date: string; count: number }[]
  diseaseDistribution: { className: string; nameId: string; count: number }[]
  feedback: { correct: number; wrong: number }
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    apiClient<Stats>("/admin/stats").then(setStats).catch(() => setStats(null))
  }, [])

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Ringkasan admin</h1>
        <p className="text-sm text-muted-foreground">Pantau penggunaan dan kesehatan sistem DaunSehat.</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Total pengguna</CardTitle></CardHeader><CardContent><p className="font-heading text-3xl font-semibold">{stats?.totalUsers ?? "-"}</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Total analisis</CardTitle></CardHeader><CardContent><p className="font-heading text-3xl font-semibold">{stats?.totalAnalyses ?? "-"}</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Abstain rate</CardTitle></CardHeader><CardContent><p className="font-heading text-3xl font-semibold">{stats ? `${Math.round(stats.abstainRate * 100)}%` : "-"}</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Feedback benar/salah</CardTitle></CardHeader><CardContent><p className="font-heading text-3xl font-semibold">{stats ? `${stats.feedback.correct}/${stats.feedback.wrong}` : "-"}</p></CardContent></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Analisis 14 hari terakhir</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {stats?.analysesPerDay?.length ? stats.analysesPerDay.map((d) => (
              <div key={d.date} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{d.date}</span>
                <span className="font-mono">{d.count}</span>
              </div>
            )) : <p className="text-sm text-muted-foreground">Belum ada data.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Distribusi penyakit teratas</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {stats?.diseaseDistribution?.length ? stats.diseaseDistribution.map((d) => (
              <div key={d.className} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-muted-foreground">{d.nameId}</span>
                <span className="font-mono">{d.count}</span>
              </div>
            )) : <p className="text-sm text-muted-foreground">Belum ada data.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
