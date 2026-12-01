"use client"

import { useEffect, useState } from "react"
import { useReducedMotion } from "motion/react"
import { ScanLineIcon, SparklesIcon } from "lucide-react"

import { LeafIllustration } from "@/components/landing/leaf-illustration"
import { Badge } from "@workspace/ui/components/badge"

const examples = [
  { plant: "Tomat", condition: "Hawar daun", confidence: 97 },
  { plant: "Apel", condition: "Kudis apel", confidence: 94 },
  { plant: "Anggur", condition: "Esca", confidence: 92 },
]

export function LeafScanner() {
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (reduceMotion) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % examples.length)
    }, 5_000)
    return () => window.clearInterval(timer)
  }, [reduceMotion])

  const result = examples[index] ?? examples[0]!

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-border bg-card shadow-[0_24px_60px_-32px_oklch(0.36_0.08_145/0.45)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "radial-gradient(circle at 30% 20%, oklch(0.75 0.15 120 / 0.14), transparent 55%), radial-gradient(circle at 78% 76%, oklch(0.36 0.08 145 / 0.12), transparent 50%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.16] mix-blend-multiply"
          style={{ backgroundImage: "url('/textures/grain.svg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-6 rounded-[1.4rem] border border-primary/10"
          style={{
            backgroundImage:
              "linear-gradient(to right, oklch(0.36 0.08 145 / 0.08) 1px, transparent 1px), linear-gradient(to bottom, oklch(0.36 0.08 145 / 0.08) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />

        <div className="absolute inset-x-6 top-6 flex items-center justify-between font-mono text-[0.65rem] tracking-[0.2em] text-muted-foreground uppercase">
          <span className="flex items-center gap-1.5">
            <ScanLineIcon className="size-3.5 text-primary" />
            Pemindai daun
          </span>
          <span>38 kelas</span>
        </div>

        <LeafIllustration className="absolute inset-x-8 top-14 bottom-24 h-auto w-auto" />

        <div
          data-scan-line
          className="leaf-scan-line absolute inset-x-8 z-10 h-px bg-gradient-to-r from-transparent via-accent to-transparent shadow-[0_0_20px_var(--accent)]"
        />

        <span className="absolute top-6 left-6 size-7 border-t-2 border-l-2 border-primary/40" />
        <span className="absolute top-6 right-6 size-7 border-t-2 border-r-2 border-primary/40" />
        <span className="absolute bottom-6 left-6 size-7 border-b-2 border-l-2 border-primary/40" />
        <span className="absolute right-6 bottom-6 size-7 border-r-2 border-b-2 border-primary/40" />

        <div
          data-scanner-result
          className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 rounded-2xl border border-border bg-background/95 p-3.5 shadow-sm backdrop-blur-sm"
        >
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <Badge variant="secondary" className="rounded-full font-mono text-[0.6rem] tracking-wide uppercase">
                Ilustrasi
              </Badge>
              <span className="truncate font-mono text-[0.6rem] tracking-[0.16em] text-muted-foreground uppercase">
                {result.plant}
              </span>
            </div>
            <p className="font-heading text-lg leading-tight font-medium text-foreground">
              {result.condition}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Contoh tampilan hasil model</p>
          </div>
          <div className="flex shrink-0 items-baseline gap-1 text-primary">
            <span className="font-heading text-2xl leading-none font-semibold tabular-nums">
              {result.confidence}
            </span>
            <span className="text-xs font-medium">%</span>
          </div>
        </div>

        <div className="absolute top-1/2 -left-9 hidden -translate-y-1/2 items-center gap-2 text-[0.6rem] font-mono tracking-[0.16em] text-muted-foreground uppercase sm:flex">
          <SparklesIcon className="size-3 text-accent" />
          ResNet50
        </div>
      </div>
    </div>
  )
}
