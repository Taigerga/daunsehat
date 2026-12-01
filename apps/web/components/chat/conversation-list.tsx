"use client"

import Link from "next/link"
import { MessageSquarePlusIcon } from "lucide-react"

import type { ConversationDto } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

export function ConversationList({
  conversations,
  activeId,
  onNew,
  creating,
}: {
  conversations: ConversationDto[]
  activeId?: string
  onNew: () => void
  creating?: boolean
}) {
  return (
    <div className="flex h-full flex-col border-r border-border">
      <div className="flex items-center justify-between p-3">
        <p className="font-medium">Percakapan</p>
        <Button size="sm" className="rounded-full" onClick={onNew} disabled={creating}>
          <MessageSquarePlusIcon data-icon="inline-start" />
          Percakapan baru
        </Button>
      </div>
      <div className="flex-1 overflow-auto p-2">
        {conversations.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">Belum ada percakapan. Mulai yang baru.</p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/chat/${c.id}`}
                  className={cn(
                    "block rounded-xl px-3 py-2 text-sm hover:bg-muted",
                    activeId === c.id && "bg-primary/10 text-primary",
                  )}
                >
                  <span className="block truncate">{c.title || "Percakapan baru"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
