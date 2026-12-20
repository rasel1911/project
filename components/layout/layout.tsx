import type { ReactNode } from 'react'
import { DashboardFooter } from '@/components/layout/footer'
import { DashboardHeader } from '@/components/layout/header'
import { DashboardMobileNavbar, DashboardNavbar } from '@/components/layout/navbar'

export function DashboardLayout({
  children,
  user,
  studentCode,
}: {
  children: ReactNode
  user: { name: string; email: string; role?: string | null }
  studentCode: string
}) {
  return (
    <div className="app-frame">
      <DashboardNavbar user={user} studentCode={studentCode} />
      <div className="main-pane">
        <DashboardHeader name={user.name} />
        <DashboardMobileNavbar role={user.role} />
        <div className="dashboard-content">{children}</div>
        <DashboardFooter />
      </div>
    </div>
  )
}
