"use client"

import { useEffect, useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table"

type AuditLog = { id: string; action: string; entity: string; entityId: string | null; createdAt: string; actor: { name: string; email: string } | null }

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/admin/audit-logs?limit=50`, { credentials: "include" })
      .then((r) => r.json())
      .then((b) => { if (b?.success) setLogs(b.data ?? []) })
      .catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Audit log</h1>
        <p className="text-sm text-muted-foreground">Catatan aksi penting pada sistem.</p>
      </section>
      <Card>
        <CardHeader><CardTitle>Log terbaru</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Waktu</TableHead><TableHead>Aktor</TableHead><TableHead>Aksi</TableHead><TableHead>Entitas</TableHead></TableRow></TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-muted-foreground">{new Date(log.createdAt).toLocaleString("id-ID")}</TableCell>
                  <TableCell>{log.actor?.name ?? "-"}</TableCell>
                  <TableCell className="font-mono text-xs">{log.action}</TableCell>
                  <TableCell>{log.entity}{log.entityId ? `:${log.entityId.slice(0, 8)}` : ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
