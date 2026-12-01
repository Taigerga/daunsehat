"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LeafIcon } from "lucide-react"
import { motion } from "motion/react"

import { ThemeToggle } from "@/components/theme-toggle"
import { MobileNav } from "@/components/layout/mobile-nav"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/fitur", label: "Fitur" },
  { href: "/tanaman", label: "Tanaman" },
  { href: "/tentang", label: "Tentang" },
]

export function SiteHeader() {
  const pathname = usePathname()

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href)
  }

  return (
    <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-8 sm:px-10">
      <div className="flex w-full max-w-5xl items-center gap-2 rounded-full border border-border bg-card/90 px-3 py-2 shadow-sm backdrop-blur-sm">
        <Link
          href="/"
          aria-label="DaunSehat"
          className="flex shrink-0 items-center gap-2 rounded-full px-1.5 py-1 text-sm font-semibold tracking-tight text-foreground"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <LeafIcon className="size-4" />
          </span>
          <span className="font-heading">DaunSehat</span>
        </Link>

        <nav aria-label="Navigasi utama" className="ml-auto hidden items-center gap-1 md:flex">
          {navigation.map((item) => {
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative isolate rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="navbar-active"
                    className="absolute inset-0 -z-10 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 480, damping: 38 }}
                  />
                )}
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <ThemeToggle />
          <Button
            render={<Link href="/masuk" />}
            nativeButton={false}
            variant="ghost"
            size="sm"
            className="hidden rounded-full sm:inline-flex"
          >
            Masuk
          </Button>
          <Button
            render={<Link href="/daftar" />}
            nativeButton={false}
            variant="outline"
            size="sm"
            className="hidden rounded-full sm:inline-flex"
          >
            Daftar
          </Button>
          <Button
            render={<Link href="/dashboard/analisis" />}
            nativeButton={false}
            size="sm"
            className="hidden rounded-full sm:inline-flex"
          >
            Mulai deteksi
          </Button>
          <MobileNav />
        </div>
      </div>
    </header>
  )
}
