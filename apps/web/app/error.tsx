"use client"

import { Button } from "@workspace/ui/components/button"

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">500</p>
      <h1 className="font-heading text-3xl font-semibold">Terjadi kesalahan</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Maaf, terjadi masalah saat memuat halaman ini. Silakan coba lagi.
      </p>
      <Button className="rounded-full" onClick={reset}>Coba lagi</Button>
    </main>
  )
}
