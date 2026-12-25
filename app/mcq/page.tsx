import Link from 'next/link'
import { ArrowRight, BookMarked, GraduationCap, Sparkles } from 'lucide-react'
import { requireSignedInUser } from '@/lib/auth/session'
import { getMcqClassCounts, questionBankClasses } from '@/lib/mcq-queries'

export const dynamic = 'force-dynamic'

export default async function McqQuestionBankPage() {
  await requireSignedInUser()
  const classCounts = await getMcqClassCounts()
  const countByClass = new Map(classCounts.map((row) => [row.academicClass, row.questionCount]))
  const totalQuestions = classCounts.reduce((total, row) => total + row.questionCount, 0)

  return (
    <main className="content mcq-page">
      <section className="mcq-hero">
        <div className="mcq-hero-copy">
          <span className="mcq-kicker"><Sparkles aria-hidden="true" size={14} /> Your practice library</span>
          <h1>MCQ question bank</h1>
          <p>Pick your study level, choose a subject and topic, then review questions with answers at your own pace.</p>
        </div>
        <div className="mcq-hero-stat" aria-label={`${totalQuestions} published questions`}>
          <span className="mcq-hero-stat-icon"><BookMarked aria-hidden="true" size={19} /></span>
          <strong>{totalQuestions.toLocaleString()}</strong>
          <span>published questions</span>
        </div>
      </section>

      <div className="mcq-section-heading">
        <div>
          <span className="eyebrow">Choose your level</span>
          <h2>Where are you studying?</h2>
        </div>
        <span className="mcq-step">01 <span>/ 03</span></span>
      </div>

      <section className="mcq-class-grid" aria-label="Choose a class">
        {questionBankClasses.map((studyClass, index) => {
          const questionCount = countByClass.get(studyClass.value) ?? 0
          return (
            <Link className={`mcq-class-card mcq-class-card-${studyClass.value}`} href={`/mcq/${studyClass.value}`} key={studyClass.value}>
              <span className="mcq-card-number">0{index + 1}</span>
              <span className="mcq-class-icon"><GraduationCap aria-hidden="true" size={22} /></span>
              <span className="mcq-class-label">{studyClass.label}</span>
              <span className="mcq-class-description">{studyClass.description}</span>
              <span className="mcq-card-footer">
                <span>{questionCount.toLocaleString()} questions</span>
                <span className="mcq-arrow"><ArrowRight aria-hidden="true" size={17} /></span>
              </span>
            </Link>
          )
        })}
      </section>
    </main>
  )
}
