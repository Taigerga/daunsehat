"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { MenuIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/fitur", label: "Fitur" },
  { href: "/tanaman", label: "Tanaman" },
  { href: "/tentang", label: "Tentang" },
]

export function MobileNav() {
  const pathname = usePathname()

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href)
  }

  return (
    <Sheet>
      <SheetTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label="Buka menu" title="Buka menu" />}
        className="md:hidden"
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(20rem,85vw)]">
        <SheetHeader>
          <SheetTitle className="font-heading text-lg">Navigasi</SheetTitle>
          <SheetDescription>Pilih halaman DaunSehat.</SheetDescription>
        </SheetHeader>

        <nav aria-label="Navigasi mobile" className="flex flex-col gap-1 px-4">
          {navigation.map((item) => {
            const active = isActive(item.href)
            return (
              <SheetClose
                key={item.href}
                render={<Link href={item.href} />}
                nativeButton={false}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
              </SheetClose>
            )
          })}
        </nav>

        <SheetFooter className="gap-2">
          <SheetClose
            nativeButton={false}
            render={
              <Button
                render={<Link href="/masuk" />}
                nativeButton={false}
                variant="outline"
                className="w-full rounded-full"
              />
            }
          >
            Masuk
          </SheetClose>
          <SheetClose
            nativeButton={false}
            render={
              <Button
                render={<Link href="/daftar" />}
                nativeButton={false}
                variant="outline"
                className="w-full rounded-full"
              />
            }
          >
            Daftar
          </SheetClose>
          <SheetClose
            nativeButton={false}
            render={
              <Button
                render={<Link href="/dashboard/analisis" />}
                nativeButton={false}
                className="w-full rounded-full"
              />
            }
          >
            Mulai deteksi
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
