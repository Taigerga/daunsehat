const steps = [
  {
    title: "Ambil foto daun",
    body: "Gunakan foto yang jelas dengan latar sederhana. Format JPG, PNG, atau WEBP maksimal 8 MB.",
  },
  {
    title: "Model menilai",
    body: "ResNet50 menghasilkan tiga prediksi teratas. Di bawah ambang 0,70, hasil ditandai tidak yakin.",
  },
  {
    title: "Baca dan tanyakan",
    body: "Periksa Grad-CAM, minta penjelasan, lalu lanjutkan di chat dengan konteks hasil yang sama.",
  },
]

export function HowItWorks() {
  return (
    <section id="cara-kerja" className="mt-24 scroll-mt-28 sm:mt-28">
      <div className="max-w-2xl">
        <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">
          Cara kerja
        </p>
        <h2 className="mt-3 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
          Tiga langkah, satu batas yang jelas.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          DaunSehat memisahkan pekerjaan model dan pekerjaan bahasa: model memberi prediksi,
          AI membantu menjelaskan hasilnya.
        </p>
      </div>

      <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
        {steps.map((step, index) => (
          <li key={step.title} className="border-t border-border pt-5">
            <span className="font-mono text-xs tracking-[0.2em] text-primary">
              0{index + 1}
            </span>
            <h3 className="mt-3 font-heading text-xl leading-snug font-medium">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
