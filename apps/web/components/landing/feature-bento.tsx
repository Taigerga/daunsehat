import {
  HistoryIcon,
  LayersIcon,
  MessageSquareTextIcon,
  ScanSearchIcon,
  ShieldCheckIcon,
} from "lucide-react"

const candidates = [
  { label: "Hawar daun akhir", value: 97 },
  { label: "Bercak bakteri", value: 2 },
  { label: "Daun sehat", value: 1 },
]

export function FeatureBento() {
  return (
    <section className="mt-24 sm:mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">
            Yang Anda lihat
          </p>
          <h2 className="mt-3 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            Bukan kotak hitam.
          </h2>
        </div>
        <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
          Contoh tampilan di bawah memakai nilai ilustratif, bukan hasil foto pengguna.
        </p>
      </div>

      <div className="mt-8 grid gap-3 md:grid-cols-3">
        <article className="flex flex-col justify-between gap-8 rounded-2xl border border-border bg-card/70 p-5 md:col-span-2 md:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <ShieldCheckIcon className="size-5 text-primary" />
              <h3 className="mt-4 font-heading text-xl font-medium">Keyakinan di atas ambang</h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Probabilitas ditampilkan apa adanya. Hasil di bawah 0,70 tidak dipaksakan menjadi
                diagnosis.
              </p>
            </div>
            <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[0.6rem] tracking-[0.14em] text-muted-foreground uppercase">
              contoh
            </span>
          </div>

          <div>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[0.6rem] tracking-[0.16em] text-muted-foreground uppercase">
                  Tomat · Hawar daun akhir
                </p>
                <p className="mt-1 font-heading text-3xl leading-none font-semibold tabular-nums">
                  97<span className="text-base font-medium text-muted-foreground">%</span>
                </p>
              </div>
              <span className="text-xs text-muted-foreground">ambang 0,70</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-[97%] rounded-full bg-primary" />
            </div>
          </div>
        </article>

        <article className="rounded-2xl border border-border bg-card/70 p-5 md:p-6">
          <LayersIcon className="size-5 text-primary" />
          <h3 className="mt-4 font-heading text-xl font-medium">Top-3 prediksi</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Tiga kandidat teratas selalu disimpan, bukan hanya pemenangnya.
          </p>
          <ol className="mt-5 space-y-2.5">
            {candidates.map((candidate, index) => (
              <li key={candidate.label} className="flex items-center gap-2 text-xs">
                <span className="w-4 font-mono text-muted-foreground">{index + 1}</span>
                <span className="flex-1 truncate text-foreground">{candidate.label}</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {candidate.value}%
                </span>
              </li>
            ))}
          </ol>
        </article>

        <article className="rounded-2xl border border-border bg-card/70 p-5 md:p-6">
          <ScanSearchIcon className="size-5 text-primary" />
          <h3 className="mt-4 font-heading text-xl font-medium">Grad-CAM</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Lihat area yang paling memengaruhi prediksi, lalu bandingkan dengan foto asli.
          </p>
          <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 62% 38%, oklch(0.78 0.15 75 / 0.85), transparent 36%), radial-gradient(circle at 44% 62%, oklch(0.55 0.19 25 / 0.7), transparent 42%), radial-gradient(circle at 70% 70%, oklch(0.75 0.15 120 / 0.5), transparent 45%)",
              }}
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 200 150"
              className="absolute inset-0 h-full w-full text-primary/40"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            >
              <path d="M30 132c34-28 76-62 140-110" />
              <path d="M56 104c14 2 28 0 40-8M84 78c14 1 26-2 38-10M112 52c12 0 22-4 32-12" />
            </svg>
          </div>
        </article>

        <article className="rounded-2xl border border-border bg-card/70 p-5 md:col-span-2 md:p-6">
          <div className="grid gap-6 sm:grid-cols-[1fr_1.1fr] sm:items-center">
            <div>
              <MessageSquareTextIcon className="size-5 text-primary" />
              <h3 className="mt-4 font-heading text-xl font-medium">
                Penjelasan yang bisa ditanyakan
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                AI hanya menerima hasil terstruktur dari model, bukan foto mentah. Tanyakan gejala,
                pencegahan, atau arti angka keyakinan.
              </p>
            </div>
            <div className="space-y-2 rounded-xl border border-border bg-background/70 p-3.5">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-xs leading-relaxed text-primary-foreground">
                Apa arti Grad-CAM di foto ini?
              </p>
              <p className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-xs leading-relaxed text-foreground">
                Warna hangat menandai area yang paling berpengaruh pada prediksi Hawar daun akhir.
                Ini bukan batas lesi yang pasti.
              </p>
            </div>
          </div>
        </article>

        <article className="rounded-2xl border border-border bg-card/70 p-5 md:p-6">
          <HistoryIcon className="size-5 text-primary" />
          <h3 className="mt-4 font-heading text-xl font-medium">Riwayat otomatis</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Setiap analisis tersimpan, bisa dibuka lagi, dan menjadi konteks percakapan.
          </p>
          <ul className="mt-5 space-y-1.5 font-mono text-[0.65rem] text-muted-foreground">
            <li className="flex justify-between gap-2 border-b border-border/70 py-1.5">
              <span className="text-foreground">Tomat</span>
              <span>97%</span>
            </li>
            <li className="flex justify-between gap-2 border-b border-border/70 py-1.5">
              <span className="text-foreground">Jagung</span>
              <span>94%</span>
            </li>
            <li className="flex justify-between gap-2 py-1.5">
              <span className="text-foreground">Anggur</span>
              <span>92%</span>
            </li>
          </ul>
        </article>
      </div>
    </section>
  )
}
