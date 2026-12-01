import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

export default function HomePage() {
  return (
    <section className="flex min-h-[65vh] flex-col items-start justify-center gap-5 py-12">
      <p className="font-mono text-xs tracking-[0.2em] text-primary uppercase">Deteksi penyakit daun</p>
      <h1 className="font-heading max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
        Deteksi penyakit daun dari foto
      </h1>
      <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
        Unggah foto daun, lihat keyakinan prediksi model, lalu minta penjelasan. Hasil bukan diagnosis
        final.
      </p>
      <Button
        render={<Link href="/analisis" />}
        nativeButton={false}
        size="lg"
        className="mt-2 rounded-full"
      >
        Mulai deteksi
      </Button>
    </section>
  )
}
