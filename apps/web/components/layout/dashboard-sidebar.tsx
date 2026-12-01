"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ActivityIcon,
  BotIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  DatabaseIcon,
  FolderClockIcon,
  LayoutDashboardIcon,
  LeafIcon,
  MessageSquareTextIcon,
  ScanSearchIcon,
  ScrollTextIcon,
  ShieldIcon,
  UserIcon,
} from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"

export type DashboardNavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const userItems: DashboardNavItem[] = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboardIcon },
  { href: "/dashboard/analisis", label: "Analisis baru", icon: ScanSearchIcon },
  { href: "/dashboard/riwayat", label: "Riwayat", icon: FolderClockIcon },
  { href: "/dashboard/chat", label: "Chat", icon: MessageSquareTextIcon },
  { href: "/tanaman", label: "Katalog", icon: LeafIcon },
  { href: "/dashboard/profil", label: "Profil", icon: UserIcon },
]

const adminItems: DashboardNavItem[] = [
  { href: "/admin", label: "Ringkasan admin", icon: ShieldIcon },
  { href: "/admin/users", label: "Pengguna", icon: UserIcon },
  { href: "/admin/analyses", label: "Analisis", icon: FolderClockIcon },
  { href: "/admin/model", label: "Model", icon: DatabaseIcon },
  { href: "/admin/knowledge", label: "Knowledge", icon: BookOpenIcon },
  { href: "/admin/ai", label: "AI", icon: BotIcon },
  { href: "/admin/audit", label: "Audit log", icon: ScrollTextIcon },
  { href: "/admin/health", label: "Kesehatan", icon: ActivityIcon },
]

export function getDashboardNavItems(variant: "user" | "admin") {
  return variant === "admin" ? adminItems : userItems
}

export function DashboardSidebar({
  variant = "user",
  collapsed,
  onCollapsedChange,
}: {
  variant?: "user" | "admin"
  collapsed: boolean
  onCollapsedChange: (next: boolean) => void
}) {
  const pathname = usePathname()
  const items = getDashboardNavItems(variant)

  return (
    <aside
      data-collapsed={collapsed ? "true" : "false"}
      className={cn(
        "hidden border-r border-border bg-card/40 md:flex md:flex-col",
        collapsed ? "md:w-18" : "md:w-64",
      )}
    >
      <div className="flex h-14 items-center justify-between px-3">
        {!collapsed ? (
          <span className="px-2 font-heading text-lg font-semibold text-primary">DaunSehat</span>
        ) : (
          <span className="px-2 font-heading text-lg font-semibold text-primary">DS</span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
          onClick={() => onCollapsedChange(!collapsed)}
        >
          <ChevronLeftIcon className={cn("size-4 transition-transform", collapsed && "rotate-180")} />
        </Button>
      </div>

      <nav className="flex-1 space-y-1 px-2 py-3">
        {items.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && item.href !== "/admin" && pathname.startsWith(item.href))
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              data-nav-item={item.label}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-0",
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="size-4 shrink-0" />
              {!collapsed ? <span>{item.label}</span> : <span className="sr-only">{item.label}</span>}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
