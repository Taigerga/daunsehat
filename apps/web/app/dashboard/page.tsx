import Link from "next/link"
import { Suspense } from "react"
import { cookies } from "next/headers"

import type { AnalysisDto, ApiSuccess } from "@workspace/shared"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

import { DeniedToast } from "@/components/dashboard/denied-toast"

function getApiBaseUrl() {
  return (
    process.env.API_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000/api/v1"
  )
}

async function getRecentAnalyses(): Promise<AnalysisDto[]> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()
  try {
    const response = await fetch(`${getApiBaseUrl()}/analyses?limit=5`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    })
    if (!response.ok) return []
    const body = (await response.json()) as ApiSuccess<AnalysisDto[]>
    return body.success ? body.data : []
  } catch {
    return []
  }
}

function topDisease(analyses: AnalysisDto[]) {
  const counts = new Map<string, { name: string; count: number }>()
  for (const item of analyses) {
    const name = item.disease?.nameId
    if (!name) continue
    const prev = counts.get(name)
    counts.set(name, { name, count: (prev?.count ?? 0) + 1 })
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)[0]?.name ?? "Belum ada"
}

export default async function DashboardPage() {
  const analyses = await getRecentAnalyses()
  const total = analyses.length
  const last = analyses[0]

  return (
    <div className="space-y-6">
      <Suspense>
        <DeniedToast />
      </Suspense>
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Ringkasan</h1>
        <p className="text-sm text-muted-foreground">Pantau analisis terbaru dan aktivitas akun Anda.</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-sm text-muted-foreground">Jumlah analisis</CardTitle></CardHeader>
          <CardContent className="pt-0"><p className="font-heading text-3xl font-semibold">{total}</p></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm text-muted-foreground">Penyakit terbanyak</CardTitle></CardHeader>
          <CardContent className="pt-0"><p className="text-lg font-medium">{topDisease(analyses)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm text-muted-foreground">Analisis terakhir</CardTitle></CardHeader>
          <CardContent className="pt-0">
            <p className="text-lg font-medium">{last ? last.disease?.nameId ?? (last.abstained ? "Tidak yakin" : "Sehat") : "Belum ada"}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Analisis terakhir</CardTitle>
          <Link href="/dashboard/analisis" className="text-sm font-medium text-primary hover:underline">Analisis baru</Link>
        </CardHeader>
        <CardContent>
          {analyses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <p className="font-medium">Belum ada analisis</p>
              <p className="mt-1 text-sm text-muted-foreground">Unggah foto daun pertama Anda untuk memulai.</p>
              <Link href="/dashboard/analisis" className="mt-4 inline-flex text-sm font-medium text-primary hover:underline">
                Mulai analisis
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {analyses.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.disease?.nameId ?? (item.abstained ? "Tidak yakin" : "Hasil analisis")}</p>
                    <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString("id-ID")}</p>
                  </div>
                  <Badge variant={item.abstained ? "outline" : "secondary"} className="rounded-full">
                    {item.abstained ? "Tidak yakin" : `${Math.round(item.probability * 100)}%`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
