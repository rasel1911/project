'use server'

import { sql } from 'drizzle-orm'
import { requireSignedInUser } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { siteActivityDaily } from '@/lib/db/schema'

export async function recordSiteActivity(seconds: number) {
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 60) {
    throw new Error('Activity duration must be between 1 and 60 seconds.')
  }

  const user = await requireSignedInUser()
  const activityDate = new Date().toISOString().slice(0, 10)

  await db.insert(siteActivityDaily).values({
    userId: user.id,
    activityDate,
    activeSeconds: seconds,
  }).onConflictDoUpdate({
    target: [siteActivityDaily.userId, siteActivityDaily.activityDate],
    set: {
      activeSeconds: sql`${siteActivityDaily.activeSeconds} + ${seconds}`,
      updatedAt: new Date(),
    },
  })
}
