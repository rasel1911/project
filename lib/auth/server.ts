import 'server-only'
import { createNeonAuth } from '@neon/auth/next/server'

const baseUrl = process.env.NEON_AUTH_BASE_URL
const secret = process.env.BETTER_AUTH_SECRET

if (!baseUrl) {
  throw new Error('NEON_AUTH_BASE_URL is required to connect to managed Neon Auth.')
}

if (!secret || secret.length < 32) {
  throw new Error('BETTER_AUTH_SECRET must be set to a random value of at least 32 characters.')
}

export const auth = createNeonAuth({
  baseUrl,
  cookies: {
    secret,
    sessionDataTtl: 60,
    sameSite: process.env.NODE_ENV === 'development' ? 'none' : 'lax',
  },
})
