import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import type { ApiSuccess, AuthUser } from "@workspace/shared"

function getApiBaseUrl() {
  return (
    process.env.API_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000/api/v1"
  )
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()
  if (!cookieHeader) return null

  try {
    const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    })
    if (!response.ok) return null
    const body = (await response.json()) as ApiSuccess<AuthUser>
    if (!body.success) return null
    return body.data
  } catch {
    return null
  }
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser()
  if (!user) redirect("/masuk")
  return user
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser()
  if (user.role !== "ADMIN") redirect("/dashboard?denied=1")
  return user
}
