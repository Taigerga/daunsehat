import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

type DiseaseInfo = {
  nameId?: string
  description?: string
  symptoms?: string
  causes?: string
  prevention?: string
  treatment?: string
}

export function KnowledgeCard({ disease }: { disease: DiseaseInfo | null }) {
  if (!disease?.description) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-xl">Informasi penyakit</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-0 text-sm leading-relaxed text-muted-foreground">
        <p>{disease.description}</p>
        {disease.symptoms ? <p><span className="font-medium text-foreground">Gejala:</span> {disease.symptoms}</p> : null}
        {disease.causes ? <p><span className="font-medium text-foreground">Penyebab:</span> {disease.causes}</p> : null}
        {disease.prevention ? <p><span className="font-medium text-foreground">Pencegahan:</span> {disease.prevention}</p> : null}
        {disease.treatment ? <p><span className="font-medium text-foreground">Penanganan:</span> {disease.treatment}</p> : null}
      </CardContent>
    </Card>
  )
}
