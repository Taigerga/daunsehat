import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

import { DiseaseList } from "@/components/catalog/disease-list"
import { getPlantBySlug, getPlants } from "@/lib/api-server"
import { Badge } from "@workspace/ui/components/badge"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const plant = await getPlantBySlug(slug)
  if (!plant) return { title: "Tanaman tidak ditemukan" }
  return {
    title: `${plant.nameId} - Katalog Tanaman`,
    description: plant.description,
  }
}

export default async function PlantDetailPage({ params }: Props) {
  const { slug } = await params
  const plant = await getPlantBySlug(slug)
  if (!plant) notFound()

  return (
    <div className="space-y-8 pb-8">
      <Link
        href="/tanaman"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" />
        Kembali ke katalog
      </Link>

      <section className="space-y-4">
        <div className="flex flex-wrap items-start gap-3">
          <div>
            <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">
              {plant.nameEn}
            </p>
            <h1 className="mt-2 font-heading text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
              {plant.nameId}
            </h1>
          </div>
          <Badge variant="secondary" className="rounded-full">
            {plant.diseases.length} kelas
          </Badge>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {plant.description}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Catatan cakupan: model mengenali 38 kelas pada 14 tanaman PlantVillage. Hasil bukan diagnosis final.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">Kelas penyakit & kondisi</h2>
        <DiseaseList diseases={plant.diseases} />
      </section>
    </div>
  )
}

export async function generateStaticParams() {
  const plants = await getPlants()
  return plants.map((plant) => ({ slug: plant.slug }))
}
