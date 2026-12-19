import { redirect } from 'next/navigation'
import { Megaphone } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getAnnouncementsForStudent } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

export default async function AnnouncementsPage() {
  const user = await requireSignedInUser()
  const [profile, announcements] = await Promise.all([getStudentProfile(user.id), getAnnouncementsForStudent(user.id)])
  if (!profile) redirect('/onboarding')
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Stay in the loop</div><h1 className="page-title">Announcements</h1><p className="page-subtitle">Important updates from your teachers and classes.</p></div></div>
      <section className="announcement-feed">
        {announcements.length ? announcements.map((item) => <article className="announcement-card" key={item.id}><span className="announcement-icon"><Megaphone aria-hidden="true" size={17} /></span><div><div className="announcement-date">{item.publishedAt?.toLocaleDateString('en', { dateStyle: 'long' })}</div><h2>{item.title}</h2><p>{item.body}</p></div></article>) : <div className="empty-state"><Megaphone aria-hidden="true" size={22} /><strong>Nothing new to announce</strong><span>Updates shared with your active classes will show here.</span></div>}
      </section>
    </main>
  </DashboardLayout>
}
