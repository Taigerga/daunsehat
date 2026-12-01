import type { Metadata } from "next"
import { CameraIcon, MessageSquareTextIcon, ScanSearchIcon, ShieldCheckIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

export const metadata: Metadata = {
  title: "Fitur",
  description: "Fitur DaunSehat untuk deteksi penyakit daun, Grad-CAM, dan penjelasan AI.",
}

const features = [
  {
    icon: CameraIcon,
    title: "Unggah foto daun",
    body: "Unggah JPG, PNG, atau WEBP hingga 8 MB. Foto diproses untuk analisis model.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Prediksi yang jujur",
    body: "Model menampilkan top-3 prediksi dan menandai hasil sebagai tidak yakin saat di bawah ambang 0,70.",
  },
  {
    icon: ScanSearchIcon,
    title: "Grad-CAM",
    body: "Lihat area daun yang paling memengaruhi prediksi untuk membantu memeriksa hasil.",
  },
  {
    icon: MessageSquareTextIcon,
    title: "Penjelasan AI",
    body: "AI menjelaskan hasil terstruktur dari model tanpa menerima foto mentah atau membuat diagnosis baru.",
  },
]

export default function FiturPage() {
  return (
    <div className="space-y-8 pb-8">
      <section className="space-y-3">
        <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">Fitur</p>
        <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
          Alat bantu skrining yang transparan
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          DaunSehat memadukan model klasifikasi gambar, visualisasi Grad-CAM, dan penjelasan AI
          dengan batas yang jelas.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader className="gap-3">
              <feature.icon className="size-5 text-primary" />
              <CardTitle className="font-heading text-xl">{feature.title}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-sm leading-relaxed text-muted-foreground">
              {feature.body}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
