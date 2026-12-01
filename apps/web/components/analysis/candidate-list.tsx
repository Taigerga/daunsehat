type Candidate = {
  classIndex: number
  className: string
  probability: number
}

export function CandidateList({ candidates }: { candidates: Candidate[] }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">Top-3 prediksi</p>
      <ol className="space-y-1.5">
        {candidates.map((c, idx) => (
          <li key={c.classIndex} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="w-4 font-mono text-muted-foreground">{idx + 1}</span>
              <span className="truncate text-foreground">{c.className}</span>
            </span>
            <span className="font-mono tabular-nums text-muted-foreground">{Math.round(c.probability * 100)}%</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
