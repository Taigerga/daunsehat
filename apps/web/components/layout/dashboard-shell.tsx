"use client"

import { useEffect, useState } from "react"

import type { AuthUser } from "@workspace/shared"

import { DashboardSidebar } from "./dashboard-sidebar"
import { DashboardTopbar } from "./dashboard-topbar"

const STORAGE_KEY = "daunsehat.sidebar.collapsed"

export function DashboardShell({
  user,
  variant = "user",
  children,
}: {
  user: AuthUser
  variant?: "user" | "admin"
  children: React.ReactNode
}) {
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === "true") setCollapsed(true)
  }, [])

  function onCollapsedChange(next: boolean) {
    setCollapsed(next)
    window.localStorage.setItem(STORAGE_KEY, String(next))
  }

  return (
    <div className="flex min-h-svh bg-background">
      <DashboardSidebar variant={variant} collapsed={collapsed} onCollapsedChange={onCollapsedChange} />
      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar user={user} variant={variant} />
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
