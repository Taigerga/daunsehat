import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

export function CtaSection() {
  return (
    <section className="relative mt-24 overflow-hidden rounded-[2rem] bg-primary text-primary-foreground sm:mt-28">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 mix-blend-soft-light"
        style={{ backgroundImage: "url('/textures/grain.svg')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 55% 80% at 85% 20%, oklch(0.75 0.15 120 / 0.45), transparent 65%)",
        }}
      />

      <div className="relative flex flex-col gap-6 p-8 sm:p-12 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary-foreground/70 uppercase">
            Mulai
          </p>
          <h2 className="mt-3 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            Mulai dari satu daun.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-primary-foreground/80">
            Unggah foto, lihat keyakinan model, dan minta penjelasan. Hasil bukan diagnosis final,
            tetapi cukup untuk menentukan langkah berikutnya.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/analisis"
            className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "rounded-full")}
          >
            Mulai analisis
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
          <Link
            href="/tanaman"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "rounded-full border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground",
            )}
          >
            Lihat katalog
          </Link>
        </div>
      </div>
    </section>
  )
}
