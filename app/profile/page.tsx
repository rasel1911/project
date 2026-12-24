import Link from 'next/link'
import { redirect } from 'next/navigation'
import { updateStudentProfile } from '@/app/actions/onboarding'
import { ActivityHeatmap } from '@/components/profile/activity-heatmap'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getRecentExamResultsForStudent, getSiteActivityForStudent, getStudentLeaderboard } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const user = await requireSignedInUser()
  const [profile, activity, recentResults, leaderboard] = await Promise.all([
    getStudentProfile(user.id),
    getSiteActivityForStudent(user.id),
    getRecentExamResultsForStudent(user.id),
    getStudentLeaderboard(),
  ])
  if (!profile) redirect('/onboarding')

  return (
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Account details</div><h1 className="page-title">My profile</h1><p className="page-subtitle">Your account identity is managed securely by EduHSC.</p></div></div>
      <ActivityHeatmap activity={activity} />
      <section aria-labelledby="recent-results-title" className="panel profile-results-panel">
        <div className="panel-heading">
          <div>
            <h2 className="panel-title" id="recent-results-title">Recent exam results</h2>
            <p className="panel-caption">Scores from your five latest submitted exams, compared as percentages.</p>
          </div>
        </div>
        {recentResults.length ? <div className="exam-results-chart">
          {recentResults.map((result) => {
            const percentage = result.totalMarks !== null && result.maxMarks > 0
              ? Math.round(Math.max(0, Math.min(100, result.totalMarks / result.maxMarks * 100)))
              : null
            return (
              <article className="exam-chart-row" key={result.attemptId}>
                <div className="exam-chart-heading">
                  <div>
                    <h3>{result.title}</h3>
                    <span>{(result.submittedAt ?? result.startedAt).toLocaleDateString()}</span>
                  </div>
                  <Link className="panel-link" href={`/exams/results/${result.attemptId}`}>View result</Link>
                </div>
                <div className="exam-chart-bar-row">
                  <div
                    aria-label={percentage === null ? 'Score pending' : `${percentage}%`}
                    aria-valuemax={100}
                    aria-valuemin={0}
                    aria-valuenow={percentage ?? 0}
                    className="exam-chart-track"
                    role="meter"
                  >
                    <span className="exam-chart-fill" style={{ width: `${percentage ?? 0}%` }} />
                  </div>
                  <strong>{percentage === null ? 'Score pending' : `${percentage}%`}</strong>
                </div>
                <p className="exam-chart-summary">
                  {result.totalMarks === null ? 'Marks pending' : `${result.totalMarks} / ${result.maxMarks} marks`}
                  {' · '}{result.correctCount} correct · {result.incorrectCount} incorrect · {result.unansweredCount} unanswered
                </p>
              </article>
            )
          })}
        </div> : <div className="empty-state">
          <strong>No submitted exam results yet</strong>
          <span>Your completed exam results will appear here.</span>
          <Link className="panel-link" href="/exams">Browse exams</Link>
        </div>}
      </section>
      <section aria-labelledby="leaderboard-title" className="panel profile-leaderboard-panel">
        <div className="panel-heading">
          <div>
            <h2 className="panel-title" id="leaderboard-title">Student leaderboard</h2>
            <p className="panel-caption">All students with submitted results, ranked by average exam score.</p>
          </div>
        </div>
        {leaderboard.length ? <div className="leaderboard-list">
          {leaderboard.map((student, index) => (
            <div className="leaderboard-row" key={student.userId}>
              <span className="leaderboard-rank">{index + 1}</span>
              <span className="leaderboard-member">
                {student.userId === user.id
                  ? <span className="leaderboard-name">{student.name} <small>You</small></span>
                  : <Link className="leaderboard-name" href={`/profile/${student.userId}`}>{student.name}</Link>}
                <small>{student.examCount} submitted {student.examCount === 1 ? 'exam' : 'exams'}</small>
              </span>
              <strong className="leaderboard-score">{Math.round(student.averagePercentage)}%</strong>
            </div>
          ))}
        </div> : <div className="empty-state">
          <strong>No exam results to rank yet</strong>
          <span>Students will appear here after submitting an exam.</span>
        </div>}
      </section>
      <section className="panel profile-panel"><div className="profile-identity"><span className="profile-avatar">{user.name.trim().slice(0, 1).toUpperCase()}</span><div><h2>{user.name}</h2><p>{user.email}</p></div></div>
        <div className="profile-locked"><span>Name and email</span><p>Managed by your sign-in provider. Update them through your account settings.</p></div>
        <form action={updateStudentProfile} className="form-shell profile-form">
          <div className="field">< label htmlFor="college">College</label><input defaultValue={profile.college ?? ''} id="college" maxLength={120} minLength={2} name="college" required /></div>
          <div className="split-fields"><div className="field"><label htmlFor="hscYear">HSC year</label><select defaultValue={String(profile.hscYear)} id="hscYear" name="hscYear">{Array.from({ length: 9 }, (_, index) => 2026 + index).map((year) => <option key={year} value={year}>{year}</option>)}</select></div><div className="field"><label htmlFor="academicGroup">Study group</label><select defaultValue={profile.academicGroup} id="academicGroup" name="academicGroup"><option value="science">Science</option><option value="business">Business studies</option><option value="humanities">Humanities</option></select></div></div>
          <div className="profile-code"><span>Student ID</span><strong>{profile.studentCode}</strong><small>Use this ID when contacting your teachers.</small></div>
          <button className="button" type="submit">Save profile</button>
        </form>
      </section>
    </main>
  )
}
