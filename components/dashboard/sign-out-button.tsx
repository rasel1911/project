'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth/client'

export function SignOutButton({ className = 'nav-link' }: { className?: string }) {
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
  return <button className={className} onClick={handleSignOut} type="button"><LogOut aria-hidden="true" size={16} /><span>Sign out</span></button>
}
