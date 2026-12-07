import { redirect } from 'next/navigation'
import { completeOnboarding } from '@/app/actions/onboarding'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function OnboardingPage() {
  const user = await requireSignedInUser()
  if (await getStudentProfile(user.id)) redirect('/')
  return (
    <main className="onboarding-page">
      <div className="onboarding-card">
        <div className="brand"><span className="brand-mark">E</span><span><span className="brand-name">EduHSC</span><span className="brand-caption" style={{ display: 'block' }}>Your study space</span></span></div>
        <div className="eyebrow" style={{ marginTop: 32 }}>A few details first</div>
        <h1 className="page-title">Make this space yours.</h1>
        <p className="page-subtitle">We use your HSC group to show relevant courses and exams.</p>
        <form action={completeOnboarding} className="form-shell onboarding-form">
          <div className="field"><label htmlFor="college">College</label><input autoComplete="organization" id="college" maxLength={120} minLength={2} name="college" placeholder="Your college name" required /></div>
          <div className="field"><label htmlFor="hscYear">HSC year</label><select defaultValue="2027" id="hscYear" name="hscYear" required>{Array.from({ length: 9 }, (_, index) => 2026 + index).map((year) => <option key={year} value={year}>{year}</option>)}</select></div>
          <fieldset className="group-field"><legend>Study group</legend><div className="group-options">
            {[
              ['science', 'Science'],
              ['business', 'Business studies'],
              ['humanities', 'Humanities'],
            ].map(([value, label]) => <label className="group-option" key={value}><input defaultChecked={value === 'science'} name="academicGroup" required type="radio" value={value} /><span>{label}</span></label>)}
          </div></fieldset>
          <button className="button" type="submit">Open my dashboard</button>
        </form>
      </div>
    </main>
  )
}
