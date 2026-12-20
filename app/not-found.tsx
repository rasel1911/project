import Link from 'next/link'
import { ArrowLeft, Compass } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <main className="fallback-page">
      <div className="fallback-card">
        <div className="fallback-orbit not-found-orbit" aria-hidden="true">
          <span className="fallback-orbit-ring" />
          <span className="fallback-icon">
            <Compass size={30} strokeWidth={1.8} />
          </span>
        </div>
        <div className="fallback-code">404</div>
        <h1>Page not found</h1>
        <p>This page may have moved or the address might be incorrect.</p>
        <div className="fallback-actions">
          <Link className="button" href="/">
            <ArrowLeft aria-hidden="true" size={15} />
            Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  )
}
