"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { MenuIcon, SearchIcon } from "lucide-react"

import type { AuthUser } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"

import { ThemeToggle } from "@/components/theme-toggle"
import { getDashboardNavItems, type DashboardNavItem } from "./dashboard-sidebar"
import { UserMenu } from "./user-menu"
import { cn } from "@workspace/ui/lib/utils"

function Breadcrumbs() {
  const pathname = usePathname()
  const parts = pathname.split("/").filter(Boolean)
  const labels: Record<string, string> = {
    dashboard: "Dashboard",
    admin: "Admin",
    analisis: "Analisis",
    riwayat: "Riwayat",
    chat: "Chat",
    profil: "Profil",
    users: "Pengguna",
    analyses: "Analisis",
    catalog: "Katalog",
    models: "Model",
  }

  let href = ""
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1 text-sm text-muted-foreground sm:flex">
      {parts.map((part, index) => {
        href += `/${part}`
        const label = labels[part] ?? part
        const last = index === parts.length - 1
        return (
          <span key={href} className="flex min-w-0 items-center gap-1">
            {index > 0 ? <span>/</span> : null}
            {last ? (
              <span className="truncate font-medium text-foreground">{label}</span>
            ) : (
              <Link href={href} className="truncate hover:text-foreground">
                {label}
              </Link>
            )}
          </span>
        )
      })}
    </nav>
  )
}

function MobileNav({ variant }: { variant: "user" | "admin" }) {
  const pathname = usePathname()
  const items = getDashboardNavItems(variant)
  return (
    <Sheet>
      <SheetTrigger
        render={<Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Buka menu" />}
      >
        <MenuIcon className="size-4" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72">
        <SheetHeader>
          <SheetTitle className="font-heading text-primary">DaunSehat</SheetTitle>
        </SheetHeader>
        <nav className="mt-4 flex flex-col gap-1 px-2">
          {items.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href || (item.href !== "/dashboard" && item.href !== "/admin" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium",
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </SheetContent>
    </Sheet>
  )
}

export function DashboardTopbar({
  user,
  variant = "user",
}: {
  user: AuthUser
  variant?: "user" | "admin"
}) {
  return (
    <header className="flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-sm">
      <MobileNav variant={variant} />
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-2">
        <label className="relative hidden lg:block">
          <span className="sr-only">Cari</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Cari..." aria-label="Cari" className="h-8 w-52 pl-8" />
        </label>
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </header>
  )
}
