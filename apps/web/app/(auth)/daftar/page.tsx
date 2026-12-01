import type { Metadata } from "next"

import { RegisterForm } from "@/components/auth/register-form"

export const metadata: Metadata = {
  title: "Daftar",
}

export default function DaftarPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Daftar</h1>
        <p className="text-sm text-muted-foreground">
          Buat akun untuk menyimpan riwayat analisis dan percakapan.
        </p>
      </div>
      <RegisterForm />
    </div>
  )
}
