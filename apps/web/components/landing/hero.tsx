import Link from "next/link"
import { ArrowRightIcon, InfoIcon } from "lucide-react"

import { LeafScanner } from "@/components/landing/leaf-scanner"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

const stats = [
  { value: "38", label: "kelas penyakit & sehat" },
  { value: "14", label: "jenis tanaman" },
  { value: "hitungan detik", label: "waktu proses" },
]

export function Hero() {
  return (
    <section className="relative isolate pt-6 sm:pt-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 60% 55% at 82% 28%, oklch(0.75 0.15 120 / 0.12), transparent 70%), radial-gradient(ellipse 40% 40% at 8% 78%, oklch(0.36 0.08 145 / 0.08), transparent 72%)",
        }}
      />

      <div className="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12">
        <div className="max-w-xl">
          <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">
            ResNet50 · PlantVillage · 38 kelas
          </p>

          <h1 className="mt-5 font-heading text-[2.9rem] leading-[1.03] font-semibold tracking-[-0.03em] text-balance sm:text-6xl">
            Deteksi penyakit daun dari foto, dengan keyakinan yang{" "}
            <span className="relative inline-block whitespace-nowrap">
              jujur
              <svg
                aria-hidden="true"
                viewBox="0 0 120 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1 left-0 h-2.5 w-full"
              >
                <path
                  d="M2 8c22-6 48-7 70-4 16 2 30 1 46-3"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.8"
                />
              </svg>
            </span>
            .
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground">
            Unggah foto daun, lihat tiga prediksi teratas beserta tingkat keyakinan model, lalu
            minta penjelasan. Jika model ragu, DaunSehat akan mengatakan tidak yakin.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/analisis"
              className={cn(buttonVariants({ size: "lg" }), "rounded-full")}
            >
              Coba Deteksi
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
            <Link
              href="/tanaman"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "rounded-full")}
            >
              Lihat Tanaman
            </Link>
          </div>

          <div data-accuracy-stats className="mt-10 border-y border-border/80 py-5">
            <dl className="grid grid-cols-3 gap-4">
              {stats.map((stat) => (
                <div key={stat.value}>
                  <dt className="font-heading text-2xl leading-none font-semibold text-foreground tabular-nums">
                    {stat.value}
                  </dt>
                  <dd className="mt-1.5 text-xs leading-snug text-muted-foreground">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex max-w-lg gap-2 text-xs leading-relaxed text-muted-foreground">
              <InfoIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <span>
                Angka akurasi berasal dari pengujian laboratorium PlantVillage, bukan jaminan
                performa di lapangan.
              </span>
            </p>
          </div>
        </div>

        <LeafScanner />
      </div>
    </section>
  )
}
