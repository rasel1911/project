'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth/client'

export function SignOutButton() {
  const router = useRouter()
  async function handleSignOut() {
    try {
      await authClient.signOut()
      router.replace('/sign-in')
      router.refresh()
    } catch {
      router.refresh()
    }
  }
  return <button className="nav-link" onClick={handleSignOut} type="button"><LogOut aria-hidden="true" size={16} /><span>Sign out</span></button>
}
