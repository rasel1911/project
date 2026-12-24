import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ActivityHeatmap } from '@/components/profile/activity-heatmap'
import { requireSignedInUser } from '@/lib/auth/session'
import { getSiteActivityForStudent, getStudentPublicProfile } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

const academicGroupLabels: Record<string, string> = {
  science: 'Science',
  business: 'Business studies',
  humanities: 'Humanities',
}

export default async function PublicStudentProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  const signedInUser = await requireSignedInUser()
  const { userId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(userId)) notFound()
  if (userId === signedInUser.id) redirect('/profile')

  const [student, activity] = await Promise.all([
    getStudentPublicProfile(userId),
    getSiteActivityForStudent(userId),
  ])
  if (!student) notFound()

  return (
    <main className="content">
      <Link className="back-link" href="/profile">Back to my profile</Link>
      <section aria-labelledby="student-profile-title" className="panel public-student-profile">
        <div className="eyebrow">Student profile</div>
        <h1 className="page-title" id="student-profile-title">{student.name}</h1>
        <dl className="public-student-details">
          <div><dt>College</dt><dd>{student.college || 'Not provided'}</dd></div>
          <div><dt>HSC year</dt><dd>{student.hscYear}</dd></div>
          <div><dt>Study group</dt><dd>{academicGroupLabels[student.academicGroup] ?? student.academicGroup}</dd></div>
        </dl>
      </section>
      <ActivityHeatmap activity={activity} />
    </main>
  )
}
