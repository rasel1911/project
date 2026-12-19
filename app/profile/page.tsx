import { redirect } from 'next/navigation'
import { updateStudentProfile } from '@/app/actions/onboarding'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Account details</div><h1 className="page-title">My profile</h1><p className="page-subtitle">Your account identity is managed securely by EduHSC.</p></div></div>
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
  </DashboardLayout>
}
