import Link from "next/link"
import { ArrowUpRightIcon } from "lucide-react"

import type { ApiSuccess, PlantSummary } from "@workspace/shared"

const fallbackPlants: PlantSummary[] = [
  {
    id: "tomat",
    slug: "tomat",
    nameId: "Tomat",
    nameEn: "Tomato",
    description: "Sembilan penyakit daun dan satu kelas sehat.",
    diseaseCount: 9,
    hasDisease: true,
  },
  {
    id: "jagung",
    slug: "jagung",
    nameId: "Jagung",
    nameEn: "Corn",
    description: "Tiga penyakit daun dan satu kelas sehat.",
    diseaseCount: 3,
    hasDisease: true,
  },
  {
    id: "apel",
    slug: "apel",
    nameId: "Apel",
    nameEn: "Apple",
    description: "Tiga penyakit daun dan satu kelas sehat.",
    diseaseCount: 3,
    hasDisease: true,
  },
  {
    id: "anggur",
    slug: "anggur",
    nameId: "Anggur",
    nameEn: "Grape",
    description: "Tiga penyakit daun dan satu kelas sehat.",
    diseaseCount: 3,
    hasDisease: true,
  },
  {
    id: "kentang",
    slug: "kentang",
    nameId: "Kentang",
    nameEn: "Potato",
    description: "Dua penyakit daun dan satu kelas sehat.",
    diseaseCount: 2,
    hasDisease: true,
  },
  {
    id: "stroberi",
    slug: "stroberi",
    nameId: "Stroberi",
    nameEn: "Strawberry",
    description: "Satu penyakit daun dan satu kelas sehat.",
    diseaseCount: 1,
    hasDisease: true,
  },
]

async function getPlants(): Promise<{ plants: PlantSummary[]; live: boolean }> {
  const apiUrl =
    process.env.API_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000/api/v1"

  try {
    const response = await fetch(`${apiUrl}/plants?limit=6`, {
      signal: AbortSignal.timeout(1_500),
      next: { revalidate: 300 },
    })
    if (!response.ok) throw new Error(`Catalog responded ${response.status}`)

    const body = (await response.json()) as ApiSuccess<PlantSummary[]>
    if (!body.success || body.data.length === 0) throw new Error("Catalog unavailable")

    return { plants: body.data, live: true }
  } catch {
    return { plants: fallbackPlants, live: false }
  }
}

export async function CatalogPreview() {
  const { plants, live } = await getPlants()

  return (
    <section className="mt-24 sm:mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">
            Katalog
          </p>
          <h2 className="mt-3 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            14 tanaman, 38 kelas.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Cakupan mengikuti dataset PlantVillage. Ini bukan daftar lengkap penyakit tanaman di
            dunia.
          </p>
        </div>
        <Link
          href="/tanaman"
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-muted"
        >
          Lihat semua tanaman
          <ArrowUpRightIcon className="size-3.5" />
        </Link>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {plants.slice(0, 6).map((plant) => (
          <Link
            key={plant.id}
            href={`/tanaman/${plant.slug}`}
            className="group flex items-center justify-between gap-4 rounded-xl border border-border bg-card/60 px-4 py-3.5 transition-colors hover:border-primary/40 hover:bg-card"
          >
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-medium text-foreground">
                {plant.nameId}
              </p>
              <p className="truncate font-mono text-[0.6rem] tracking-[0.12em] text-muted-foreground uppercase">
                {plant.nameEn}
              </p>
            </div>
            <span className="shrink-0 text-right text-xs text-muted-foreground">
              {plant.diseaseCount > 0 ? `${plant.diseaseCount} penyakit` : "hanya sehat"}
            </span>
          </Link>
        ))}
      </div>

      {!live ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Pratinjau memakai katalog bawaan karena server katalog belum tersambung.
        </p>
      ) : null}
    </section>
  )
}
