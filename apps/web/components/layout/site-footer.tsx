import { Separator } from "@workspace/ui/components/separator"

export function SiteFooter() {
  return (
    <footer className="px-4 pb-8 pt-12">
      <Separator className="mx-auto max-w-5xl" />
      <div className="mx-auto flex max-w-5xl flex-col gap-2 pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>Model dilatih pada PlantVillage. Hasil bukan diagnosis final.</p>
        <p className="font-mono text-xs">© 2026 DaunSehat</p>
      </div>
    </footer>
  )
}
