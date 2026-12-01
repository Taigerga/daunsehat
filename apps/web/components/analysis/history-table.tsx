"use client"

import Link from "next/link"

import type { AnalysisDto } from "@workspace/shared"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

export function HistoryTable({
  items,
  onDelete,
}: {
  items: AnalysisDto[]
  onDelete: (id: string) => void
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Waktu</TableHead>
            <TableHead>Hasil</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(item.createdAt).toLocaleString("id-ID")}
              </TableCell>
              <TableCell className="font-medium">
                {item.disease?.nameId ?? (item.abstained ? "Tidak yakin" : "Hasil analisis")}
              </TableCell>
              <TableCell>
                <Badge variant={item.abstained ? "outline" : "secondary"} className="rounded-full">
                  {item.abstained ? "Tidak yakin" : `${Math.round(item.probability * 100)}%`}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Link href={`/dashboard/riwayat/${item.id}`}>
                    <Button variant="outline" size="sm" className="rounded-full">Lihat detail</Button>
                  </Link>
                  <Button variant="ghost" size="sm" className="rounded-full text-destructive" onClick={() => onDelete(item.id)}>
                    Hapus
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
