import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { getSignedInUser } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

export default async function SignInPage() {
  const user = await getSignedInUser()
  if (user) redirect('/')
  return <AuthForm />
}
