'use server'

import { randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireSignedInUser } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { studentProfiles } from '@/lib/db/schema'

export async function completeOnboarding(formData: FormData) {
  const user = await requireSignedInUser()
  const college = String(formData.get('college') ?? '').trim()
  const hscYear = Number(formData.get('hscYear'))
  const academicGroup = String(formData.get('academicGroup') ?? '')

  if (college.length < 2 || college.length > 120) throw new Error('Enter a valid college name.')
  if (!Number.isInteger(hscYear) || hscYear < 2020 || hscYear > 2040) throw new Error('Choose a valid HSC year.')
  if (!['science', 'business', 'humanities'].includes(academicGroup)) throw new Error('Choose a valid study group.')

  const studentCode = `HSC${hscYear}${randomBytes(3).toString('hex').toUpperCase()}`
  await db.insert(studentProfiles).values({
    userId: user.id,
    studentCode,
    college,
    hscYear,
    academicGroup,
  }).onConflictDoNothing({ target: studentProfiles.userId })

  revalidatePath('/')
  redirect('/')
}

export async function updateStudentProfile(formData: FormData) {
  const user = await requireSignedInUser()
  const college = String(formData.get('college') ?? '').trim()
  const academicGroup = String(formData.get('academicGroup') ?? '')
  const hscYear = Number(formData.get('hscYear'))
  if (college.length < 2 || college.length > 120) throw new Error('Enter a valid college name.')
  if (!Number.isInteger(hscYear) || hscYear < 2020 || hscYear > 2040) throw new Error('Choose a valid HSC year.')
  if (!['science', 'business', 'humanities'].includes(academicGroup)) throw new Error('Choose a valid study group.')

  await db.update(studentProfiles)
    .set({ college, hscYear, academicGroup, updatedAt: new Date() })
    .where(eq(studentProfiles.userId, user.id))
  revalidatePath('/profile')
  revalidatePath('/')
}
