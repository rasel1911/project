import { redirect } from 'next/navigation'
import { DashboardHome } from '@/components/dashboard/dashboard-home'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { requireSignedInUser } from '@/lib/auth/session'
import { getDashboardData } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const user = await requireSignedInUser()
  const data = await getDashboardData(user.id)
  if (!data) redirect('/onboarding')
  return <DashboardShell user={user} studentCode={data.profile.studentCode}><DashboardHome data={data} name={user.name} /></DashboardShell>
}
