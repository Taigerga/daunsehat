"use client"

import { useState } from "react"

export function GradcamSlider({ imageUrl, heatmapUrl }: { imageUrl: string; heatmapUrl: string | null }) {
  const [value, setValue] = useState<number>(50)

  if (!heatmapUrl) {
    return <img src={imageUrl} alt="Foto daun" className="w-full rounded-xl border border-border" />
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-muted">
        <img src={heatmapUrl} alt="Grad-CAM" className="absolute inset-0 h-full w-full object-cover" />
        <img
          src={imageUrl}
          alt="Foto daun"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        aria-label="Geser untuk membandingkan foto dan Grad-CAM"
        className="w-full accent-primary"
      />
    </div>
  )
}
