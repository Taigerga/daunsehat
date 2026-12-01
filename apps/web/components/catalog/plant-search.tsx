"use client"

import { useMemo, useState } from "react"
import { SearchIcon } from "lucide-react"

import type { PlantSummary } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { PlantCard } from "./plant-card"

type Filter = "all" | "healthy-only" | "has-disease"

export function PlantSearch({ plants }: { plants: PlantSummary[] }) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("all")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return plants.filter((plant) => {
      const matchesQuery =
        q.length === 0 ||
        plant.nameId.toLowerCase().includes(q) ||
        plant.nameEn.toLowerCase().includes(q) ||
        plant.slug.toLowerCase().includes(q)

      const matchesFilter =
        filter === "all"
          ? true
          : filter === "healthy-only"
            ? !plant.hasDisease
            : plant.hasDisease

      return matchesQuery && matchesFilter
    })
  }, [filter, plants, query])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Cari tanaman</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tanaman..."
            aria-label="Cari tanaman"
            className="pl-9"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={filter === "all" ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setFilter("all")}
          >
            Semua
          </Button>
          <Button
            type="button"
            variant={filter === "has-disease" ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setFilter("has-disease")}
          >
            Punya penyakit
          </Button>
          <Button
            type="button"
            variant={filter === "healthy-only" ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setFilter("healthy-only")}
          >
            Hanya sehat
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Menampilkan <span className="font-medium text-foreground">{filtered.length}</span> dari{" "}
        {plants.length} tanaman.
      </p>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((plant) => (
            <PlantCard key={plant.id} plant={plant} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="font-medium text-foreground">Tanaman tidak ditemukan</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Coba kata kunci lain atau ubah filter.
          </p>
        </div>
      )}
    </div>
  )
}
