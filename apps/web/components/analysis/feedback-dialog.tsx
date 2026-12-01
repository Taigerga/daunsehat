"use client"

import { useState } from "react"

import type { DiseaseSummary } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { cn } from "@workspace/ui/lib/utils"

export function FeedbackDialog({
  open,
  onOpenChange,
  diseases,
  onSubmit,
  loading,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  diseases: DiseaseSummary[]
  onSubmit: (classIndex: number) => Promise<void> | void
  loading: boolean
}) {
  const [selected, setSelected] = useState<number | null>(null)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Pilih kelas yang benar</DialogTitle>
          <DialogDescription>
            Pilih kelas penyakit yang menurut Anda paling sesuai dengan foto ini.
          </DialogDescription>
        </DialogHeader>

        <div role="listbox" aria-label="Kelas penyakit" className="max-h-72 overflow-auto rounded-xl border border-border p-1">
          {diseases.map((disease) => (
            <button
              key={disease.id}
              type="button"
              role="option"
              aria-selected={selected === disease.classIndex}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm",
                selected === disease.classIndex ? "bg-primary/10 text-primary" : "hover:bg-muted",
              )}
              onClick={() => setSelected(disease.classIndex)}
            >
              <span className="truncate">{disease.nameId}</span>
              <span className="ml-2 font-mono text-xs text-muted-foreground">{disease.classIndex}</span>
            </button>
          ))}
        </div>

        <DialogFooter>
          <Button
            className="rounded-full"
            disabled={selected === null || loading}
            onClick={() => selected !== null && onSubmit(selected)}
          >
            {loading ? "Mengirim..." : "Kirim feedback"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
