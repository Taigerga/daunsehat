import type { Metadata } from "next"

import { PlantSearch } from "@/components/catalog/plant-search"
import { getPlants } from "@/lib/api-server"

export const metadata: Metadata = {
  title: "Katalog Tanaman",
  description: "Jelajahi 14 tanaman dan 38 kelas penyakit daun yang didukung DaunSehat.",
}

export default async function TanamanPage() {
  const plants = await getPlants()

  return (
    <div className="space-y-8 pb-8">
      <section className="space-y-3">
        <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">
          Katalog
        </p>
        <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
          Tanaman yang didukung
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          DaunSehat mencakup 14 jenis tanaman dan 38 kelas daun dari dataset PlantVillage.
          Cakupan ini membantu skrining, bukan daftar lengkap semua penyakit tanaman.
        </p>
      </section>

      <PlantSearch plants={plants} />
    </div>
  )
}
