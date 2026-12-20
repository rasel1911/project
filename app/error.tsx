'use client'

import { AlertTriangle, RotateCcw } from 'lucide-react'

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="fallback-page" role="alert">
      <div className="fallback-card">
        <div className="fallback-orbit" aria-hidden="true">
          <span className="fallback-orbit-ring" />
          <span className="fallback-icon">
            <AlertTriangle size={30} strokeWidth={1.8} />
          </span>
        </div>
        <div className="eyebrow">Something went wrong</div>
        <h1>We could not load this page</h1>
        <p>EduHSC encountered an unexpected error. Try again, or return to your dashboard.</p>
        <div className="fallback-actions">
          <button className="button" type="button" onClick={reset}>
            <RotateCcw aria-hidden="true" size={15} />
            Try again
          </button>
          <a className="button secondary" href="/">
            Back to dashboard
          </a>
        </div>
      </div>
    </main>
  )
}
