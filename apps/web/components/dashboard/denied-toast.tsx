"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

export function DeniedToast() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const denied = searchParams.get("denied")

  useEffect(() => {
    if (denied) {
      toast.error("Akses ditolak")
      router.replace("/dashboard")
    }
  }, [denied, router])

  return null
}
