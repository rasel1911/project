'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, BookOpenCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth/client'

type AuthMode = 'sign-in' | 'sign-up'

export function AuthForm({ initialMode = 'sign-in' }: { initialMode?: AuthMode }) {
  const router = useRouter()
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    try {
      const result = mode === 'sign-in'
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: String(form.get('name') ?? '').trim() })
      if (result.error) {
        setError('We could not complete that request. Check your details and try again.')
        return
      }
      router.replace('/')
      router.refresh()
    } catch {
      setError('We could not connect to EduHSC right now. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <Link className="brand" href="/" aria-label="EduHSC home"><span className="brand-mark">E</span><span><span className="brand-name">EduHSC</span><span className="brand-caption" style={{ display: 'block' }}>Your study space</span></span></Link>
        <div className="auth-visual-copy"><div className="eyebrow" style={{ color: 'var(--accent)' }}>Built for your HSC journey</div><h1>Make every study session count.</h1><p>Your courses, class updates, and exam practice — together in one calm, focused space.</p><Image className="auth-visual-image" src="/study-session.png" alt="A student studying with a textbook and notebook" width={900} height={600} priority /></div>
        <div className="auth-visual-footer">A better way to stay on track.</div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <Link className="back-link" href="/" aria-label="Back to EduHSC"><ArrowLeft aria-hidden="true" size={15} /> EduHSC</Link>
          <span className="auth-icon"><BookOpenCheck aria-hidden="true" size={20} /></span>
          <h2>{mode === 'sign-in' ? 'Welcome back' : 'Start your study space'}</h2>
          <p>{mode === 'sign-in' ? 'Sign in to pick up where you left off.' : 'Create your account, then add your HSC details.'}</p>
          <form className="form-shell" onSubmit={handleSubmit}>
            {mode === 'sign-up' && <div className="field"><label htmlFor="name">Full name</label><input autoComplete="name" id="name" maxLength={80} minLength={2} name="name" placeholder="e.g. Samira Rahman" required /></div>}
            <div className="field"><label htmlFor="email">Email address</label><input autoComplete="email" id="email" maxLength={254} name="email" placeholder="you@example.com" required type="email" /></div>
            <div className="field"><label htmlFor="password">Password</label><input autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} id="password" maxLength={128} minLength={8} name="password" placeholder="At least 8 characters" required type="password" /></div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button auth-submit" disabled={pending} type="submit">{pending ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}{!pending && <ArrowRight aria-hidden="true" size={15} />}</button>
          </form>
          <p className="auth-switch">{mode === 'sign-in' ? 'New to EduHSC?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError('') }} type="button">{mode === 'sign-in' ? 'Create an account' : 'Sign in'}</button></p>
          <p className="auth-privacy">Your account is protected by secure, managed authentication.</p>
        </div>
      </section>
    </div>
  )
}
