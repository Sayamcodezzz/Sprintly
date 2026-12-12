import { useState } from 'react'
import { MONTHS } from '../../data/dashboardData'

/** Row labels for a Sunday-first week, matching GitHub's graph. */
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', '']

/**
 * Show a month label only when that month occupies enough columns to be
 * readable. This drops the tiny partial month at the start of a slice.
 */
function getMonthLabels(weeks) {
  const labels = weeks.map(() => '')
  let segmentStart = 0

  for (let i = 1; i <= weeks.length; i += 1) {
    const changed =
      i === weeks.length ||
      weeks[i].monthIndex !== weeks[segmentStart].monthIndex

    if (changed) {
      const length = i - segmentStart
      const isTinyLeadingSegment = segmentStart === 0 && length < 4
      if (!isTinyLeadingSegment) {
        labels[segmentStart] = MONTHS[weeks[segmentStart].monthIndex]
      }
      segmentStart = i
    }
  }

  return labels
}

export default function ContributionHeatmap({ weeks }) {
  const [tooltip, setTooltip] = useState(null)
  const monthLabels = getMonthLabels(weeks)

  const showTooltip = (event, day) => {
    if (day.future) return
    const rect = event.currentTarget.getBoundingClientRect()
    setTooltip({
      text:
        day.count === 0
          ? `No contributions on ${day.dateLabel}`
          : `${day.count} contribution${
              day.count === 1 ? '' : 's'
            } on ${day.dateLabel}`,
      x: rect.left + rect.width / 2,
      y: rect.top,
    })
  }

  const hideTooltip = () => setTooltip(null)

  return (
    <div className="heatmap">
      <div className="heatmap__day-labels" aria-hidden="true">
        {DAY_LABELS.map((label, index) => (
          <span key={index} className="heatmap__day-label">
            {label}
          </span>
        ))}
      </div>

      <div className="heatmap__scroll">
        <div className="heatmap__grid">
          {weeks.map((week, weekIndex) => (
            <div className="heatmap__week" key={`week-${weekIndex}`}>
              {week.days.map((day) => (
                <button
                  key={day.key}
                  type="button"
                  tabIndex={day.future ? -1 : 0}
                  disabled={day.future}
                  className={`heatmap__cell level-${day.level} ${
                    day.future ? 'is-future' : ''
                  }`}
                  aria-label={
                    day.future
                      ? undefined
                      : `${
                          day.count === 0
                            ? 'No contributions'
                            : `${day.count} contributions`
                        } on ${day.dateLabel}`
                  }
                  onMouseEnter={(event) => showTooltip(event, day)}
                  onMouseLeave={hideTooltip}
                  onFocus={(event) => showTooltip(event, day)}
                  onBlur={hideTooltip}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="heatmap__months" aria-hidden="true">
          {monthLabels.map((label, index) => (
            <span key={index} className="heatmap__month">
              {label}
            </span>
          ))}
        </div>
      </div>

      {tooltip && (
        <div
          className="heatmap__tooltip"
          role="tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  )
}
