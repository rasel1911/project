import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { DashboardFooter } from '@/components/layout/footer'
import { DashboardHeader } from '@/components/layout/header'
import { DashboardMobileNavbar, DashboardNavbar } from '@/components/layout/navbar'
import { SiteActivityTracker } from '@/components/layout/site-activity-tracker'
import { getSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: {
    default: 'EduHSC — Your HSC study space',
    template: '%s · EduHSC',
  },
  description: 'A focused HSC learning platform for courses, classes, and exam practice.',
  applicationName: 'EduHSC',
  generator: 'Next.js',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f4f7fb',
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getSignedInUser()
  const profile = user ? await getStudentProfile(user.id) : null

  return (
    <html lang="en" className="bg-background">
      <body className={`${geist.variable} ${geistMono.variable} font-sans antialiased`}>
        {user && profile ? (
          <div className="app-frame">
            <SiteActivityTracker />
            <DashboardNavbar user={user} studentCode={profile.studentCode} />
            <div className="main-pane">
              <DashboardHeader name={user.name} />
              <DashboardMobileNavbar role={user.role} />
              <div className="dashboard-content">{children}</div>
              <DashboardFooter />
            </div>
          </div>
        ) : (
          children
        )}
      </body>
    </html>
  )
}
