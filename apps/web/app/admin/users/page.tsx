"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table"
import { apiClient } from "@/lib/api-client"

type AdminUser = { id: string; name: string; email: string; role: "USER" | "ADMIN"; isActive: boolean; createdAt: string }

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"}/admin/users?limit=50`, { credentials: "include" })
      const body = await res.json()
      if (body?.success) setUsers(body.data ?? [])
    } catch {}
  }, [])

  useEffect(() => { void load() }, [load])

  async function toggleActive(user: AdminUser) {
    try {
      await apiClient(`/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ isActive: !user.isActive }) })
      toast.success("Status pengguna diperbarui.")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui pengguna.")
    }
  }

  async function toggleRole(user: AdminUser) {
    try {
      await apiClient(`/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ role: user.role === "ADMIN" ? "USER" : "ADMIN" }) })
      toast.success("Role pengguna diperbarui.")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui role.")
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Pengguna</h1>
        <p className="text-sm text-muted-foreground">Kelola role dan status aktif pengguna.</p>
      </section>
      <Card>
        <CardHeader><CardTitle>Daftar pengguna</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell><Badge variant="outline" className="rounded-full">{u.role}</Badge></TableCell>
                  <TableCell><Badge variant={u.isActive ? "secondary" : "outline"} className="rounded-full">{u.isActive ? "Aktif" : "Nonaktif"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" className="rounded-full" onClick={() => toggleRole(u)}>Ubah role</Button>
                      <Button size="sm" variant="ghost" className="rounded-full" onClick={() => toggleActive(u)}>{u.isActive ? "Nonaktifkan" : "Aktifkan"}</Button>
                    </div>
                  </TableCell>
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
