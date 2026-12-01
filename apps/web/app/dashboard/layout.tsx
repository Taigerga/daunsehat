import { requireUser } from "@/lib/auth-server"
import { DashboardShell } from "@/components/layout/dashboard-shell"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  return (
    <DashboardShell user={user} variant="user">
      {children}
    </DashboardShell>
  )
}
