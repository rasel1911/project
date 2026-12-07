import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, BookOpen, CalendarClock, ClipboardCheck, GraduationCap, Sparkles } from 'lucide-react'
import type { getDashboardData } from '@/lib/data'

type DashboardData = NonNullable<Awaited<ReturnType<typeof getDashboardData>>>

function StatCard({ label, value, note, icon: Icon }: { label: string; value: string | number; note: string; icon: typeof BookOpen }) {
  return (
    <section className="stat-card" aria-label={`${label}: ${value}`}>
      <div className="stat-head"><span>{label}</span><span className="stat-icon"><Icon aria-hidden="true" size={17} /></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </section>
  )
}

export function DashboardHome({ data, name }: { data: DashboardData; name: string }) {
  const firstName = name.trim().split(/\s+/)[0] || 'there'
  const progress = data.totalLessons ? Math.round(data.completedLessons / data.totalLessons * 100) : 0
  return (
    <main className="content">
      <div className="page-heading">
        <div><div className="eyebrow">Your learning space</div><h1 className="page-title">Good to see you, {firstName}.</h1><p className="page-subtitle">A clear path, one study session at a time.</p></div>
        <Link className="button button-small" href="/courses"><BookOpen aria-hidden="true" size={15} /> Browse courses</Link>
      </div>
      <div className="grid stats-grid">
        <StatCard label="Active courses" value={data.courses.length} note="Courses you’re enrolled in" icon={GraduationCap} />
        <StatCard label="Lessons completed" value={`${data.completedLessons}/${data.totalLessons}`} note="Across your published lessons" icon={BookOpen} />
        <StatCard label="Exams submitted" value={data.submittedExams} note={`${data.attendedSessions} class sessions attended`} icon={ClipboardCheck} />
      </div>
      <div className="grid dashboard-grid">
        <section className="panel">
          <div className="panel-heading"><div><h2 className="panel-title">Keep your momentum</h2><p className="panel-caption">Your course activity, from your enrolled classes.</p></div><Sparkles aria-hidden="true" color="var(--primary)" size={18} /></div>
          {data.courses.length ? <div className="course-list">
            {data.courses.slice(0, 4).map((course) => (
              <Link className="course-row" href="/courses" key={`${course.courseId}-${course.batchName}`}>
                <span className="course-symbol"><BookOpen aria-hidden="true" size={18} /></span>
                <span className="course-info"><span className="course-name">{course.title}</span><span className="course-meta">{course.subjectName} · {course.batchName}</span><span className="progress-track" aria-hidden="true"><span className="progress-value" style={{ display: 'block', width: `${course.percent}%` }} /></span><span className="progress-label">{course.complete} of {course.lessonCount} lessons complete</span></span>
                <ArrowRight aria-hidden="true" color="var(--muted-foreground)" size={16} />
              </Link>
            ))}
          </div> : <div className="empty-state"><BookOpen aria-hidden="true" size={22} /><strong>Your course list is ready to grow</strong><span>Browse the course catalog to see classes available for your HSC group.</span><Link className="panel-link" href="/courses">Explore courses <ArrowRight aria-hidden="true" size={13} /></Link></div>}
          <div className="progress-summary"><span>Overall lesson progress</span><strong>{progress}%</strong><span className="progress-track" aria-label={`${progress}% of lessons completed`}><span className="progress-value" style={{ display: 'block', width: `${progress}%` }} /></span></div>
        </section>
        <div className="grid" style={{ gap: 18 }}>
          <section className="panel">
            <div className="panel-heading"><div><h2 className="panel-title">Upcoming exams</h2><p className="panel-caption">Only exams assigned to your active batches.</p></div><Link className="panel-link" href="/exams">View all</Link></div>
            {data.exams.length ? <div>
              {data.exams.map((exam) => {
                const date = exam.startsAt ? new Date(exam.startsAt) : null
                return <Link className="exam-row" href={`/exams/${exam.id}`} key={exam.id}>
                  <span className="exam-date"><span className="exam-day">{date ? date.getDate() : '—'}</span><span className="exam-month">{date ? date.toLocaleDateString('en', { month: 'short' }) : 'Open'}</span></span>
                  <span className="exam-info"><span className="exam-name">{exam.title}</span><span className="exam-meta">{exam.durationMinutes} min · {exam.examType}</span></span>
                  <ArrowRight aria-hidden="true" color="var(--muted-foreground)" size={15} />
                </Link>
              })}
            </div> : <div className="empty-state"><CalendarClock aria-hidden="true" size={22} /><strong>No scheduled exams yet</strong><span>When your teacher assigns an exam to your batch, it will appear here.</span></div>}
          </section>
          <section className="study-card">
            <Image src="/study-session.png" alt="A student reviewing an open textbook and taking notes" width={900} height={600} />
            <div><span className="eyebrow">A small reminder</span><p>Consistency is a study strategy.</p><span>Pick one lesson and give it your full attention.</span></div>
          </section>
        </div>
      </div>
      <section className="panel announcement-panel">
        <div className="panel-heading"><div><h2 className="panel-title">Class announcements</h2><p className="panel-caption">Updates shared with your batches.</p></div><Link className="panel-link" href="/announcements">See all</Link></div>
        {data.announcements.length ? <div className="activity-list">{data.announcements.map((item) => <article className="announcement-row" key={item.id}><span className="announcement-dot" /><div><h3>{item.title}</h3><p>{item.body}</p><time>{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : ''}</time></div></article>)}</div> : <div className="empty-state"><span>Announcements from your teachers will appear here.</span></div>}
      </section>
    </main>
  )
}
