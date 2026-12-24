import { formatActiveDuration } from '@/lib/format'

type ActivityDay = {
  activityDate: string
  activeSeconds: number
}

export function ActivityHeatmap({ activity }: { activity: ActivityDay[] }) {
  const today = new Date()
  const endDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
  const firstDate = new Date(endDate)
  firstDate.setUTCDate(firstDate.getUTCDate() - 364)
  const gridStart = new Date(firstDate)
  gridStart.setUTCDate(gridStart.getUTCDate() - ((gridStart.getUTCDay() + 6) % 7))
  const dayCount = Math.ceil((endDate.getTime() - gridStart.getTime()) / 86_400_000) + 1
  const weekCount = Math.ceil(dayCount / 7)
  const activityByDate = new Map(activity.map((day) => [day.activityDate, day.activeSeconds]))
  const days = Array.from({ length: weekCount * 7 }, (_, index) => {
    const date = new Date(gridStart)
    date.setUTCDate(date.getUTCDate() + index)
    return date
  })
  const visibleDays = days.filter((date) => date >= firstDate && date <= endDate)
  const activeDays = visibleDays.filter((date) => (activityByDate.get(date.toISOString().slice(0, 10)) ?? 0) > 0).length
  const totalActiveSeconds = visibleDays.reduce(
    (total, date) => total + (activityByDate.get(date.toISOString().slice(0, 10)) ?? 0),
    0,
  )
  const monthLabels = new Map<number, string>()
  let previousMonth = ''
  days.forEach((date, index) => {
    if (date < firstDate || date > endDate) return
    const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
    if (month !== previousMonth) monthLabels.set(Math.floor(index / 7), month)
    previousMonth = month
  })

  return (
    <section aria-labelledby="activity-title" className="panel profile-activity-panel">
      <div className="activity-heading">
        <div>
          <h2 className="panel-title" id="activity-title">{activeDays} active {activeDays === 1 ? 'day' : 'days'} in the last year</h2>
          <p className="panel-caption">{formatActiveDuration(totalActiveSeconds)} active on EduHSC · Only time while EduHSC is visible and focused is counted.</p>
        </div>
      </div>
      <div aria-label="Daily site activity over the last year" className="activity-chart">
        <div aria-hidden="true" className="activity-weekdays">
          {['Mon', '', 'Wed', '', 'Fri', '', ''].map((day, index) => <span key={index}>{day}</span>)}
        </div>
        <div className="activity-scroll">
          <div aria-hidden="true" className="activity-months" style={{ gridTemplateColumns: `repeat(${weekCount}, 11px)` }}>
            {Array.from({ length: weekCount }, (_, weekIndex) => <span key={weekIndex}>{monthLabels.get(weekIndex) ?? ''}</span>)}
          </div>
          <div className="activity-weeks" style={{ gridTemplateColumns: `repeat(${weekCount}, 11px)` }}>
            {Array.from({ length: weekCount }, (_, weekIndex) => (
              <div className="activity-week" key={weekIndex}>
                {days.slice(weekIndex * 7, weekIndex * 7 + 7).map((date) => {
                  const dateKey = date.toISOString().slice(0, 10)
                  const seconds = date < firstDate || date > endDate ? 0 : activityByDate.get(dateKey) ?? 0
                  const level = seconds === 0 ? 0 : seconds < 900 ? 1 : seconds < 3600 ? 2 : seconds < 10_800 ? 3 : 4
                  const dateLabel = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
                  const description = seconds > 0 ? `${formatActiveDuration(seconds)} active` : 'No recorded activity'
                  return (
                    <span
                      aria-label={`${dateLabel}: ${description}`}
                      className={`activity-cell activity-level-${level}`}
                      key={dateKey}
                      role="img"
                      title={`${dateLabel}: ${description}`}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="activity-legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => <span className={`activity-cell activity-level-${level}`} key={level} />)}
        <span>More</span>
      </div>
    </section>
  )
}
