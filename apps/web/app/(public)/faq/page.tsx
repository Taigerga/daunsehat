import type { Metadata } from "next"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"

export const metadata: Metadata = {
  title: "FAQ",
  description: "Pertanyaan umum tentang DaunSehat.",
}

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

export default function FaqPage() {
  return (
    <div className="space-y-8 pb-8">
      <section className="space-y-3">
        <p className="font-mono text-[0.68rem] tracking-[0.24em] text-primary uppercase">FAQ</p>
        <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
          Pertanyaan umum
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Jawaban singkat tentang cara kerja, batasan, dan privasi DaunSehat.
        </p>
      </section>

      <Accordion defaultValue={["diagnosis"]} className="border-t border-border">
        {faqs.map((faq) => (
          <AccordionItem key={faq.value} value={faq.value}>
            <AccordionTrigger className="py-4 text-[0.95rem]">{faq.question}</AccordionTrigger>
            <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
