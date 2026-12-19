import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, ClipboardCheck, Clock3 } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getExamCatalogForStudent } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

export default async function ExamsPage() {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  const exams = await getExamCatalogForStudent(user.id)
  const uniqueExams = [...new Map(exams.map((exam) => [exam.id, exam])).values()]
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Practice with purpose</div><h1 className="page-title">Exams</h1><p className="page-subtitle">Practice sets and scheduled exams assigned to your classes.</p></div></div>
      {uniqueExams.length ? <div className="exam-list-grid">{uniqueExams.map((exam) => {
        const available = exam.submittedAttempts < exam.maxAttempts
        return <article className="exam-card" key={exam.id}>
          <div className="exam-card-top"><span className="exam-card-icon"><ClipboardCheck aria-hidden="true" size={19} /></span><span className="pill">{exam.examType}</span></div>
          <h2>{exam.title}</h2><p>{exam.description || `Assigned to ${exam.batchName}.`}</p>
          <div className="exam-card-meta"><span><Clock3 aria-hidden="true" size={14} /> {exam.durationMinutes} min</span><span>{exam.submittedAttempts}/{exam.maxAttempts} attempts used</span></div>
          <Link className="button button-small" href={`/exams/${exam.id}`}>{exam.activeAttempt ? 'Resume exam' : available ? 'View exam' : 'View result'} <ArrowRight aria-hidden="true" size={14} /></Link>
        </article>
      })}</div> : <div className="empty-state catalog-empty"><ClipboardCheck aria-hidden="true" size={24} /><strong>No exams assigned yet</strong><span>When a teacher publishes an exam for one of your classes, it will show here.</span><Link className="panel-link" href="/courses">Browse available courses</Link></div>}
    </main>
  </DashboardLayout>
}
