"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { apiClient } from "@/lib/api-client"

export function DeleteAccountDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const [loading, setLoading] = useState(false)

  async function onDelete() {
    setLoading(true)
    try {
      await apiClient("/users/me", { method: "DELETE" })
      toast.success("Akun dihapus.")
      router.push("/")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus akun.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" className="rounded-full" />}>
        Hapus akun
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hapus akun</DialogTitle>
          <DialogDescription>
            Tindakan ini permanen. Ketik <span className="font-semibold">HAPUS</span> untuk konfirmasi.
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="confirm-delete">Ketik HAPUS</FieldLabel>
          <Input id="confirm-delete" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => setOpen(false)}>Batal</Button>
          <Button
            variant="destructive"
            className="rounded-full"
            disabled={confirmText !== "HAPUS" || loading}
            onClick={onDelete}
          >
            Konfirmasi hapus akun
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
