import Link from 'next/link'

export function DashboardFooter() {
  return (
    <footer className="dashboard-footer">
      <span>EduHSC <span aria-hidden="true">·</span> Your study space</span>
      <Link href="/profile">Account settings</Link>
    </footer>
  )
}
