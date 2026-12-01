import type { DiseaseDetail } from "@workspace/shared"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

const severityLabel: Record<string, string> = {
  LOW: "Rendah",
  MEDIUM: "Sedang",
  HIGH: "Tinggi",
}

export function DiseaseList({ diseases }: { diseases: DiseaseDetail[] }) {
  return (
    <div className="space-y-4">
      {diseases.map((disease) => (
        <Card key={disease.id} data-disease-item>
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle className="font-heading text-lg leading-tight text-balance">
                  {disease.nameId}
                </CardTitle>
                <p className="mt-1 font-mono text-[0.65rem] tracking-[0.14em] text-muted-foreground uppercase">
                  {disease.className}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant={disease.isHealthy ? "outline" : "secondary"} className="rounded-full">
                  {disease.isHealthy ? "Sehat" : "Penyakit"}
                </Badge>
                {!disease.isHealthy ? (
                  <Badge variant="outline" className="rounded-full">
                    Keparahan: {severityLabel[disease.severity] ?? disease.severity}
                  </Badge>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-sm leading-relaxed text-muted-foreground">
            <p>{disease.description}</p>
            <details className="rounded-xl border border-border bg-background/60 p-3">
              <summary className="cursor-pointer font-medium text-foreground">
                Lihat penjelasan
              </summary>
              <div className="mt-3 space-y-2">
                <p><span className="font-medium text-foreground">Gejala:</span> {disease.symptoms}</p>
                <p><span className="font-medium text-foreground">Penyebab:</span> {disease.causes}</p>
                <p><span className="font-medium text-foreground">Pencegahan:</span> {disease.prevention}</p>
                <p><span className="font-medium text-foreground">Penanganan:</span> {disease.treatment}</p>
              </div>
            </details>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
