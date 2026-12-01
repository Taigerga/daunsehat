type Candidate = { className?: string; probability?: number };

export type AnalysisForContext = {
  probability: number;
  abstained: boolean;
  predictedClassIndex: number | null;
  modelVersion: { version: string };
  top3Json: unknown;
  aiExplanation: string | null;
  disease: {
    className: string;
    nameId: string;
    isHealthy: boolean;
    description: string;
    symptoms: string;
    causes: string;
    prevention: string;
    treatment: string;
    plant: { nameId: string };
  } | null;
};

/**
 * Konteks faktual untuk LLM. Hanya ringkasan hasil ML dan pengetahuan
 * katalog yang dikirim — gambar mentah atau base64 tidak pernah masuk prompt.
 */
export function formatAnalysisContext(analysis: AnalysisForContext): string {
  const disease = analysis.disease;
  const top3 = Array.isArray(analysis.top3Json)
    ? (analysis.top3Json as Candidate[])
    : [];

  return [
    "KONTEKS HASIL MODEL (sumber kebenaran):",
    `Tanaman: ${disease?.plant.nameId ?? "-"}`,
    `Kondisi: ${disease?.nameId ?? "Tidak yakin (abstain)"}`,
    `Kelas model: ${disease?.className ?? "-"}`,
    `Keyakinan: ${Math.round(analysis.probability * 100)}%`,
    `Top-3: ${top3
      .map((item) => `${item.className ?? "-"} (${Math.round((item.probability ?? 0) * 100)}%)`)
      .join(", ")}`,
    `Status abstain: ${analysis.abstained ? "YA" : "TIDAK"}`,
    `Versi model: ${analysis.modelVersion.version}`,
    `Pengetahuan katalog — deskripsi: ${disease?.description ?? "-"}`,
    `Gejala: ${disease?.symptoms ?? "-"}`,
    `Penyebab: ${disease?.causes ?? "-"}`,
    `Pencegahan: ${disease?.prevention ?? "-"}`,
    `Penanganan: ${disease?.treatment ?? "-"}`,
    analysis.aiExplanation ? `Penjelasan sebelumnya: ${analysis.aiExplanation}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
