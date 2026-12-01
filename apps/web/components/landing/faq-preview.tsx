"use client"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"

const faqs = [
  {
    value: "diagnosis",
    question: "Apakah hasil DaunSehat bisa dipakai sebagai diagnosis final?",
    answer:
      "Tidak. Hasil adalah bantuan skrining dari model yang dilatih pada foto laboratorium PlantVillage. Untuk keputusan penanganan, tetap periksa tanaman secara langsung atau konsultasikan dengan penyuluh atau ahli tanaman.",
  },
  {
    value: "tidak-yakin",
    question: "Mengapa hasil bisa ditandai tidak yakin?",
    answer:
      "Jika probabilitas tertinggi berada di bawah ambang 0,70, sistem tidak memaksakan diagnosis. Coba ambil foto ulang dengan pencahayaan cukup, daun memenuhi bingkai, dan latar sederhana.",
  },
  {
    value: "privasi",
    question: "Apakah foto saya dikirim ke layanan AI?",
    answer:
      "Model gambar berjalan di layanan lokal. Penjelasan AI hanya menerima hasil terstruktur dari model, seperti nama kelas, probabilitas, dan tiga prediksi teratas, bukan foto mentah atau berkas gambar.",
  },
  {
    value: "cakupan",
    question: "Tanaman apa saja yang didukung?",
    answer:
      "Ada 14 jenis tanaman dan 38 kelas pada dataset: apel, blueberry, ceri, jagung, anggur, jeruk, persik, paprika, kentang, frambos, kedelai, labu, stroberi, dan tomat. Tanaman di luar cakupan ini tidak dapat dikenali dengan andal.",
  },
]

export function FaqPreview() {
  return (
    <section className="mt-24 sm:mt-28">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <div>
          <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">
            Pertanyaan umum
          </p>
          <h2 className="mt-3 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            Batas yang perlu diketahui.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Kejujuran soal cakupan dan ketidakpastian adalah bagian dari alat ini.
          </p>
        </div>

        <Accordion defaultValue={["diagnosis"]} className="border-t border-border">
          {faqs.map((faq) => (
            <AccordionItem key={faq.value} value={faq.value}>
              <AccordionTrigger className="py-4 text-[0.95rem]">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
