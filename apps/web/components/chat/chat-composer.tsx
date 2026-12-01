"use client"

import { useState } from "react"
import { SendIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"

export function ChatComposer({
  onSend,
  disabled,
}: {
  onSend: (content: string) => Promise<void> | void
  disabled?: boolean
}) {
  const [value, setValue] = useState("")

  async function submit() {
    const text = value.trim()
    if (!text || disabled) return
    setValue("")
    await onSend(text)
  }

  return (
    <div className="flex items-end gap-2 border-t border-border p-3">
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Tulis pesan..."
        className="min-h-10 resize-none rounded-xl"
        rows={1}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            void submit()
          }
        }}
      />
      <Button className="rounded-full" size="icon" aria-label="Kirim" disabled={disabled || !value.trim()} onClick={() => void submit()}>
        <SendIcon className="size-4" />
      </Button>
    </div>
  )
}
