import { redirect } from 'next/navigation'
import { CalendarCheck2, CalendarX2 } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentAttendance, getStudentProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function AttendancePage() {
  const user = await requireSignedInUser()
  const [profile, records] = await Promise.all([getStudentProfile(user.id), getStudentAttendance(user.id)])
  if (!profile) redirect('/onboarding')
  const present = records.filter((record) => record.status === 'present').length
  const total = records.length
  const rate = total ? Math.round(present / total * 100) : 0
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Show up for yourself</div><h1 className="page-title">Attendance</h1><p className="page-subtitle">A record of the class sessions connected to your enrolled batches.</p></div></div>
      <section className="attendance-overview"><div className="attendance-rate"><span className="eyebrow">Attendance rate</span><strong>{total ? `${rate}%` : '—'}</strong><span>{present} of {total} recorded sessions attended</span></div><div className="attendance-note"><CalendarCheck2 aria-hidden="true" size={20} /><p>Attendance is recorded by your teacher after each class session.</p></div></section>
      <section className="panel"><div className="panel-heading"><div><h2 className="panel-title">Session history</h2><p className="panel-caption">Your most recent class records.</p></div></div>
        {records.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Class session</th><th>Date</th><th>Status</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td>{record.title}</td><td>{record.startsAt.toLocaleDateString('en', { dateStyle: 'medium' })}</td><td><span className={`pill attendance-${record.status}`}>{record.status}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><CalendarX2 aria-hidden="true" size={22} /><strong>No attendance records yet</strong><span>Your class history will appear after a teacher records your first session.</span></div>}
      </section>
    </main>
  </DashboardLayout>
}
