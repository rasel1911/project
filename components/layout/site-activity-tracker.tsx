'use client'

import { useEffect } from 'react'
import { recordSiteActivity } from '@/app/actions/activity'

const SYNC_INTERVAL_MS = 30_000
const MAX_SECONDS_PER_REQUEST = 60

export function SiteActivityTracker() {
  useEffect(() => {
    let active = document.visibilityState === 'visible' && document.hasFocus()
    let lastCheckpoint = performance.now()
    let pendingSeconds = 0
    let sending = false

    function syncActivity() {
      const now = performance.now()
      if (active) {
        pendingSeconds += Math.min(Math.floor((now - lastCheckpoint) / 1000), MAX_SECONDS_PER_REQUEST)
      }
      lastCheckpoint = now

      if (sending || pendingSeconds < 1) return
      const batch = Math.min(pendingSeconds, MAX_SECONDS_PER_REQUEST)
      sending = true
      void recordSiteActivity(batch).then(() => {
        pendingSeconds -= batch
      }).catch((error: unknown) => {
        console.error('Unable to record site activity.', error)
      }).finally(() => {
        sending = false
      })
    }

    function updateActiveState() {
      syncActivity()
      active = document.visibilityState === 'visible' && document.hasFocus()
      lastCheckpoint = performance.now()
    }

    const intervalId = window.setInterval(syncActivity, SYNC_INTERVAL_MS)
    document.addEventListener('visibilitychange', updateActiveState)
    window.addEventListener('focus', updateActiveState)
    window.addEventListener('blur', updateActiveState)

    return () => {
      syncActivity()
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', updateActiveState)
      window.removeEventListener('focus', updateActiveState)
      window.removeEventListener('blur', updateActiveState)
    }
  }, [])

  return null
}
