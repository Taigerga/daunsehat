import type { ApiSuccess, PlantDetail, PlantSummary } from "@workspace/shared"

import { CATALOG_FALLBACK } from "./catalog-fallback"

function getApiBaseUrl() {
  return (
    process.env.API_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000/api/v1"
  )
}

function toSummary(plant: PlantDetail): PlantSummary {
  const { diseases: _diseases, ...summary } = plant
  return summary
}

export async function getPlants(): Promise<PlantSummary[]> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/plants?limit=50`, {
      signal: AbortSignal.timeout(1_500),
      next: { revalidate: 300 },
    })
    if (!response.ok) throw new Error(`Plants responded ${response.status}`)

    const body = (await response.json()) as ApiSuccess<PlantSummary[]>
    if (!body.success || !Array.isArray(body.data)) throw new Error("Invalid plants response")
    return body.data
  } catch {
    return CATALOG_FALLBACK.map(toSummary)
  }
}

export async function getPlantBySlug(slug: string): Promise<PlantDetail | null> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/plants/${encodeURIComponent(slug)}`, {
      signal: AbortSignal.timeout(1_500),
      next: { revalidate: 300 },
    })
    if (response.status === 404) {
      return CATALOG_FALLBACK.find((plant) => plant.slug === slug) ?? null
    }
    if (!response.ok) throw new Error(`Plant responded ${response.status}`)

    const body = (await response.json()) as ApiSuccess<PlantDetail>
    if (!body.success || !body.data) throw new Error("Invalid plant response")
    return body.data
  } catch {
    return CATALOG_FALLBACK.find((plant) => plant.slug === slug) ?? null
  }
}

export async function getPlantDetailOrFallback(slug: string): Promise<PlantDetail | null> {
  return getPlantBySlug(slug)
}
