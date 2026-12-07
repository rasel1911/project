'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, CalendarDays, ClipboardCheck, GraduationCap, LayoutDashboard, Megaphone, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { SignOutButton } from '@/components/dashboard/sign-out-button'

const links = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/courses', label: 'My courses', icon: BookOpen },
  { href: '/exams', label: 'Exams', icon: ClipboardCheck },
  { href: '/attendance', label: 'Attendance', icon: CalendarDays },
  { href: '/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/profile', label: 'My profile', icon: UserRound },
]

function NavLinks({ mobile = false, role }: { mobile?: boolean; role?: string | null }) {
  const pathname = usePathname()
  const visibleLinks = role === 'admin' ? [...links, { href: '/manage', label: 'Manage', icon: GraduationCap }] : links
  return visibleLinks.map(({ href, label, icon: Icon }) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
    return (
      <Link className={`${mobile ? 'mobile-link' : 'nav-link'}${active ? ' active' : ''}`} href={href} key={href}>
        <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
        <span>{label}</span>
      </Link>
    )
  })
}

export function DashboardShell({ children, user, studentCode }: { children: ReactNode; user: { name: string; email: string; role?: string | null }; studentCode: string }) {
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return (
    <div className="app-frame">
      <aside className="sidebar" aria-label="Main navigation">
        <Link className="brand" href="/" aria-label="EduHSC home">
          <span className="brand-mark">E</span>
          <span><span className="brand-name">EduHSC</span><span className="brand-caption" style={{ display: 'block' }}>Your study space</span></span>
        </Link>
        <div className="nav-section">
          <span className="nav-label">Learning</span>
          <nav className="sidebar-nav"><NavLinks role={user.role} /></nav>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="avatar" aria-hidden="true">{initials || 'S'}</span>
            <span className="user-meta"><span className="user-name">{user.name}</span><span className="user-detail">Student · {studentCode}</span></span>
          </div>
          <SignOutButton />
        </div>
      </aside>
      <div className="main-pane">
        <header className="topbar">
          <span className="crumb">EduHSC <span aria-hidden="true">/</span> Learning portal</span>
          <div className="topbar-right"><span className="topbar-date">HSC · {new Date().getFullYear()} session</span><span className="avatar" aria-label={`Signed in as ${user.name}`}>{initials || 'S'}</span></div>
        </header>
        <nav className="mobile-nav" aria-label="Main navigation"><NavLinks mobile role={user.role} /></nav>
        {children}
      </div>
    </div>
  )
}
