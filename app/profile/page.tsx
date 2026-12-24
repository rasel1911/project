import Link from 'next/link'
import { redirect } from 'next/navigation'
import { updateStudentProfile } from '@/app/actions/onboarding'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getRecentExamResultsForStudent, getSiteActivityForStudent } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

function formatActiveDuration(seconds: number) {
  if (seconds < 60) return `${seconds} sec`
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  if (hours === 0) return `${minutes} min`
  return remainingMinutes === 0 ? `${hours} hr` : `${hours} hr ${remainingMinutes} min`
}

export default async function ProfilePage() {
  const user = await requireSignedInUser()
  const [profile, activity, recentResults] = await Promise.all([
    getStudentProfile(user.id),
    getSiteActivityForStudent(user.id),
    getRecentExamResultsForStudent(user.id),
  ])
  if (!profile) redirect('/onboarding')

  const today = new Date()
  const endDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
  const firstDate = new Date(endDate)
  firstDate.setUTCDate(firstDate.getUTCDate() - 364)
  const gridStart = new Date(firstDate)
  gridStart.setUTCDate(gridStart.getUTCDate() - ((gridStart.getUTCDay() + 6) % 7))
  const dayCount = Math.ceil((endDate.getTime() - gridStart.getTime()) / 86_400_000) + 1
  const weekCount = Math.ceil(dayCount / 7)
  const activityByDate = new Map(activity.map((day) => [day.activityDate, day.activeSeconds]))
  const days = Array.from({ length: weekCount * 7 }, (_, index) => {
    const date = new Date(gridStart)
    date.setUTCDate(date.getUTCDate() + index)
    return date
  })
  const visibleDays = days.filter((date) => date >= firstDate && date <= endDate)
  const activeDays = visibleDays.filter((date) => (activityByDate.get(date.toISOString().slice(0, 10)) ?? 0) > 0).length
  const totalActiveSeconds = visibleDays.reduce(
    (total, date) => total + (activityByDate.get(date.toISOString().slice(0, 10)) ?? 0),
    0,
  )
  const monthLabels = new Map<number, string>()
  let previousMonth = ''
  days.forEach((date, index) => {
    if (date < firstDate || date > endDate) return
    const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
    if (month !== previousMonth) monthLabels.set(Math.floor(index / 7), month)
    previousMonth = month
  })

  return (
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Account details</div><h1 className="page-title">My profile</h1><p className="page-subtitle">Your account identity is managed securely by EduHSC.</p></div></div>
      <section aria-labelledby="activity-title" className="panel profile-activity-panel">
        <div className="activity-heading">
          <div>
            <h2 className="panel-title" id="activity-title">{activeDays} active {activeDays === 1 ? 'day' : 'days'} in the last year</h2>
            <p className="panel-caption">{formatActiveDuration(totalActiveSeconds)} active on EduHSC · Only time while this tab is visible and focused is counted.</p>
          </div>
        </div>
        <div aria-label="Daily site activity over the last year" className="activity-chart">
          <div aria-hidden="true" className="activity-weekdays">
            {['Mon', '', 'Wed', '', 'Fri', '', ''].map((day, index) => <span key={index}>{day}</span>)}
          </div>
          <div className="activity-scroll">
            <div aria-hidden="true" className="activity-months" style={{ gridTemplateColumns: `repeat(${weekCount}, 11px)` }}>
              {Array.from({ length: weekCount }, (_, weekIndex) => <span key={weekIndex}>{monthLabels.get(weekIndex) ?? ''}</span>)}
            </div>
            <div className="activity-weeks" style={{ gridTemplateColumns: `repeat(${weekCount}, 11px)` }}>
              {Array.from({ length: weekCount }, (_, weekIndex) => (
                <div className="activity-week" key={weekIndex}>
                  {days.slice(weekIndex * 7, weekIndex * 7 + 7).map((date) => {
                    const dateKey = date.toISOString().slice(0, 10)
                    const seconds = date < firstDate || date > endDate ? 0 : activityByDate.get(dateKey) ?? 0
                    const level = seconds === 0 ? 0 : seconds < 900 ? 1 : seconds < 3600 ? 2 : seconds < 10_800 ? 3 : 4
                    const dateLabel = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
                    const description = seconds > 0 ? `${formatActiveDuration(seconds)} active` : 'No recorded activity'
                    return (
                      <span
                        aria-label={`${dateLabel}: ${description}`}
                        className={`activity-cell activity-level-${level}`}
                        key={dateKey}
                        role="img"
                        title={`${dateLabel}: ${description}`}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="activity-legend">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => <span className={`activity-cell activity-level-${level}`} key={level} />)}
          <span>More</span>
        </div>
      </section>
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
