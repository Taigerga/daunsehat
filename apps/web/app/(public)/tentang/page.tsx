import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Tentang",
  description: "Tentang DaunSehat, model, batasan, dan tujuan proyek.",
}

export default function TentangPage() {
  return (
    <div className="space-y-8 pb-8">
      <section className="space-y-3">
        <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">Tentang</p>
        <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
          Tentang DaunSehat
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          DaunSehat adalah aplikasi web skrining penyakit daun tanaman berbasis model
          PlantVillage ResNet50. Tujuannya membantu pengguna memahami kemungkinan kondisi daun
          dari foto, bukan menggantikan diagnosis ahli.
        </p>
      </section>

      <section className="grid gap-6 rounded-2xl border border-border bg-card/50 p-6 sm:grid-cols-2">
        <div className="space-y-2">
          <h2 className="font-heading text-xl font-medium">Model & data</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Model dilatih pada dataset PlantVillage dengan 14 tanaman dan 38 kelas. Akurasi
            laboratorium tidak sama dengan performa di lapangan.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="font-heading text-xl font-medium">Batas penggunaan</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Gunakan hasil sebagai alat bantu awal. Jika model tidak yakin atau gejala tidak
            sesuai, ambil foto ulang dan konsultasikan dengan penyuluh atau ahli tanaman.
          </p>
        </div>
      </section>
    </div>
  )
}
