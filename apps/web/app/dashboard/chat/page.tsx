"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import type { ConversationDto } from "@workspace/shared"

import { ConversationList } from "@/components/chat/conversation-list"
import { apiClient } from "@/lib/api-client"

export default function ChatPage() {
  const router = useRouter()
  const [conversations, setConversations] = useState<ConversationDto[]>([])
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/conversations?limit=20`, { credentials: "include" })
      const body = await res.json()
      if (body?.success) setConversations(body.data ?? [])
    } catch {}
  }, [])

  useEffect(() => { void load() }, [load])

  async function createNew() {
    setCreating(true)
    try {
      const data = await apiClient<ConversationDto>("/conversations", { method: "POST", body: JSON.stringify({}) })
      router.push(`/dashboard/chat/${data.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat percakapan.")
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="grid h-[calc(100dvh-10rem)] min-h-[32rem] overflow-hidden rounded-2xl border border-border bg-card/30 md:grid-cols-[280px_1fr]">
      <ConversationList conversations={conversations} onNew={createNew} creating={creating} />
      <div className="flex items-center justify-center p-6 text-sm text-muted-foreground">
        Pilih percakapan atau buat percakapan baru untuk mulai chat.
      </div>
    </div>
  )
}
