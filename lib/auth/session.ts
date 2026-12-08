import 'server-only'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from './server'

export type SignedInUser = {
  id: string
  name: string
  email: string
  image?: string | null
  role?: string | null
}

function getRequestOrigin(requestHeaders: Headers): string {
  const origin = requestHeaders.get('origin')
  if (origin) return new URL(origin).origin

  const referer = requestHeaders.get('referer')
  if (referer) return new URL(referer).origin

  const host =
    requestHeaders.get('x-forwarded-host')?.split(',')[0].trim() ??
    requestHeaders.get('host')
  if (!host) throw new Error('Unable to determine the request host for auth session lookup.')

  const protocol =
    requestHeaders.get('x-forwarded-proto')?.split(',')[0].trim() ??
    (process.env.NODE_ENV === 'development' ? 'http' : 'https')
  return new URL(`${protocol}://${host}`).origin
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export async function getSignedInUser(): Promise<SignedInUser | null> {
  const requestHeaders = await headers()
  const request = new Request(new URL('/api/auth/get-session', getRequestOrigin(requestHeaders)), {
    headers: requestHeaders,
  })
  const { GET } = auth.handler()
  const response = await GET(request, { params: Promise.resolve({ path: ['get-session'] }) })
  if (!response.ok) return null

  const result: unknown = await response.json()
  if (!isRecord(result) || !isRecord(result.user)) return null

  const user = result.user
  if (typeof user.id !== 'string' || typeof user.name !== 'string' || typeof user.email !== 'string') {
    return null
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: typeof user.image === 'string' || user.image === null ? user.image : undefined,
    role: typeof user.role === 'string' || user.role === null ? user.role : undefined,
  }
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
