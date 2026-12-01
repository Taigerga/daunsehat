"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"

import type { AnalysisDto, ConversationDto } from "@workspace/shared"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ConversationList } from "@/components/chat/conversation-list"
import { MessageBubble } from "@/components/chat/message-bubble"
import { apiClient } from "@/lib/api-client"
import { postSse } from "@/lib/sse"

type ChatMessage = {
  id: string
  role: "USER" | "ASSISTANT" | "SYSTEM"
  content: string
  analysis?: AnalysisDto | null
}

type ConversationDetail = ConversationDto & { messages?: ChatMessage[] }

export default function ChatDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = params?.id
  const [conversations, setConversations] = useState<ConversationDto[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [sending, setSending] = useState(false)
  const [creating, setCreating] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/conversations?limit=20`, { credentials: "include" })
      const body = await res.json()
      if (body?.success) setConversations(body.data ?? [])
    } catch {}
  }, [])

  const loadConversation = useCallback(async () => {
    if (!id) return
    try {
      const data = await apiClient<ConversationDetail>(`/conversations/${id}`)
      setMessages(data.messages ?? [])
    } catch {
      setMessages([])
    }
  }, [id])

  useEffect(() => { void loadConversations() }, [loadConversations])
  useEffect(() => { void loadConversation() }, [loadConversation])
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }) }, [messages])

  async function createNew() {
    setCreating(true)
    try {
      const data = await apiClient<ConversationDto>("/conversations", { method: "POST", body: JSON.stringify({}) })
      await loadConversations()
      router.push(`/dashboard/chat/${data.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membuat percakapan.")
    } finally {
      setCreating(false)
    }
  }

  async function send(content: string) {
    if (!id) return
    const userMsg: ChatMessage = { id: `tmp-${Date.now()}`, role: "USER", content }
    setMessages((prev) => [...prev, userMsg])
    setSending(true)
    let assistant = ""
    const assistantId = `tmp-a-${Date.now()}`
    setMessages((prev) => [...prev, { id: assistantId, role: "ASSISTANT", content: "" }])
    try {
      await postSse(`/conversations/${id}/messages`, { content }, {
        onDelta: (text) => {
          assistant += text
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: assistant } : m)))
        },
        onDone: () => {},
        onError: (err) => {
          toast.error(err.message)
        },
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengirim pesan.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid h-[calc(100dvh-10rem)] min-h-[32rem] overflow-hidden rounded-2xl border border-border bg-card/30 md:grid-cols-[280px_1fr]">
      <ConversationList conversations={conversations} activeId={id} onNew={createNew} creating={creating} />
      <div className="flex min-w-0 flex-col">
        <div className="flex-1 space-y-4 overflow-auto p-4">
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">Mulai percakapan dengan mengirim pesan.</p>
          ) : (
            messages.map((m) => <MessageBubble key={m.id} role={m.role} content={m.content} analysis={m.analysis} />)
          )}
          <div ref={bottomRef} />
        </div>
        <ChatComposer onSend={send} disabled={sending} />
      </div>
    </div>
  )
}
