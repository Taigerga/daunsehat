import { requireAdmin } from "@/lib/auth-server"
import { DashboardShell } from "@/components/layout/dashboard-shell"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin()
  return (
    <DashboardShell user={user} variant="admin">
      {children}
    </DashboardShell>
  )
}
