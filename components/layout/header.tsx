import Link from 'next/link'
import { SignOutButton } from '@/components/dashboard/sign-out-button'

export function DashboardHeader({ name }: { name: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return (
    <header className="topbar">
      <Link className="topbar-brand" href="/" aria-label="EduHSC home">
        <span className="brand-mark">E</span>
        <span className="brand-name">EduHSC</span>
      </Link>
      <span className="crumb">Learning portal <span aria-hidden="true">/</span> Your study space</span>
      <div className="topbar-right">
        <span className="topbar-date">HSC · {new Date().getFullYear()} session</span>
        <SignOutButton className="mobile-sign-out" />
        <span className="avatar" aria-label={`Signed in as ${name}`}>{initials || 'S'}</span>
      </div>
    </header>
  )
}
