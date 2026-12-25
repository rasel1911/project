'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookMarked, BookOpen, CalendarDays, ClipboardCheck, GraduationCap, LayoutDashboard, Megaphone, UserRound } from 'lucide-react'
import { SignOutButton } from '@/components/dashboard/sign-out-button'

const links = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/courses', label: 'My courses', icon: BookOpen },
  { href: '/mcq', label: 'MCQ question bank', icon: BookMarked },
  { href: '/exams', label: 'Exams', icon: ClipboardCheck },
  { href: '/attendance', label: 'Attendance', icon: CalendarDays },
  { href: '/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/profile', label: 'My profile', icon: UserRound },
]

function NavLinks({ mobile, role }: { mobile: boolean; role?: string | null }) {
  const pathname = usePathname()
  const visibleLinks = role === 'admin' ? [...links, { href: '/manage', label: 'Manage', icon: GraduationCap }] : links

  return visibleLinks.map(({ href, label, icon: Icon }) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
    return (
      <Link
        aria-current={active ? 'page' : undefined}
        className={`${mobile ? 'mobile-link' : 'nav-link'}${active ? ' active' : ''}`}
        href={href}
        key={href}
      >
        <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
        <span>{label}</span>
      </Link>
    )
  })
}

export function DashboardNavbar({
  user,
  studentCode,
}: {
  user: { name: string; role?: string | null }
  studentCode: string
}) {
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return (
    <>
      <aside className="sidebar" aria-label="Main navigation">
        <Link className="brand" href="/" aria-label="EduHSC home">
          <span className="brand-mark">E</span>
          <span>
            <span className="brand-name">EduHSC</span>
            <span className="brand-caption" style={{ display: 'block' }}>Your study space</span>
          </span>
        </Link>
        <div className="nav-section">
          <span className="nav-label">Learning</span>
          <nav className="sidebar-nav"><NavLinks mobile={false} role={user.role} /></nav>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="avatar" aria-hidden="true">{initials || 'S'}</span>
            <span className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="user-detail">Student · {studentCode}</span>
            </span>
          </div>
          <SignOutButton />
        </div>
      </aside>
    </>
  )
}

export function DashboardMobileNavbar({ role }: { role?: string | null }) {
  return (
    <nav className="mobile-nav" aria-label="Main navigation">
      <NavLinks mobile role={role} />
    </nav>
  )
}
