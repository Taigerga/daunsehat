import Link from "next/link"

import type { PlantSummary } from "@workspace/shared"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

export function PlantCard({ plant }: { plant: PlantSummary }) {
  return (
    <Link href={`/tanaman/${plant.slug}`} data-plant-card className="group block">
      <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-card/80">
        <CardHeader className="gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="font-heading text-xl leading-tight text-balance">
                {plant.nameId}
              </CardTitle>
              <p className="mt-1 font-mono text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase">
                {plant.nameEn}
              </p>
            </div>
            <Badge variant={plant.hasDisease ? "secondary" : "outline"} className="shrink-0 rounded-full">
              {plant.diseaseCount > 0 ? `${plant.diseaseCount} penyakit` : "Sehat"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm leading-relaxed text-muted-foreground">{plant.description}</p>
        </CardContent>
      </Card>
    </Link>
  )
}
