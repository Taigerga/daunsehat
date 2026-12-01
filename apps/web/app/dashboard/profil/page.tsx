"use client"

import { useEffect, useState } from "react"

import type { AuthUser } from "@workspace/shared"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"

import { DeleteAccountDialog } from "@/components/profile/delete-account-dialog"
import { PasswordForm } from "@/components/profile/password-form"
import { ProfileForm } from "@/components/profile/profile-form"
import { apiClient } from "@/lib/api-client"

export default function ProfilPage() {
  const [user, setUser] = useState<AuthUser | null>(null)

  useEffect(() => {
    apiClient<AuthUser>("/auth/me").then(setUser).catch(() => setUser(null))
  }, [])

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Profil</h1>
        <p className="text-sm text-muted-foreground">Kelola informasi akun dan keamanan Anda.</p>
      </section>

      <Card>
        <CardHeader><CardTitle>Informasi profil</CardTitle></CardHeader>
        <CardContent>
          {user ? <ProfileForm defaultName={user.name} /> : <p className="text-sm text-muted-foreground">Memuat profil...</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Ubah password</CardTitle></CardHeader>
        <CardContent><PasswordForm /></CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader><CardTitle>Zona berbahaya</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Menghapus akun akan menghapus data Anda secara permanen.</p>
          <DeleteAccountDialog />
        </CardContent>
      </Card>
    </div>
  )
}
