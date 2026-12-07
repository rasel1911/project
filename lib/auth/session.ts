import 'server-only'
import { redirect } from 'next/navigation'
import { auth } from './server'

export type SignedInUser = {
  id: string
  name: string
  email: string
  image?: string | null
  role?: string | null
}

export async function getSignedInUser(): Promise<SignedInUser | null> {
  const result = await auth.getSession()
  if (result.error || !result.data?.user) return null
  const user = result.data.user as typeof result.data.user & { role?: string | null }
  return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role }
}

export async function requireSignedInUser() {
  const user = await getSignedInUser()
  if (!user) redirect('/sign-in')
  return user
}

export async function requireAdmin() {
  const user = await requireSignedInUser()
  if (user.role !== 'admin') redirect('/')
  return user
}
