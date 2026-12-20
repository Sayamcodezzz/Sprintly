import { useState } from 'react'
import Icon from '../icons/Icon'
import SectionHeader from './SectionHeader'
import ContributionHeatmap from './ContributionHeatmap'
import { heatmapPeriods } from '../../data/dashboardData'

export default function ContributionActivity({ weeks }) {
  const [period, setPeriod] = useState('Last 6 Months')

  const selected =
    heatmapPeriods.find((option) => option.label === period) ??
    heatmapPeriods[1]
  const visibleWeeks = weeks.slice(-selected.weeks)

  return (
    <section className="panel contribution-activity" aria-label="Contribution activity">
      <SectionHeader
        icon="bar-chart"
        title="Contribution Activity"
        iconClassName="accent-purple"
      >
        <div className="select-wrap">
          <select
            className="select"
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            aria-label="Contribution time period"
          >
            {heatmapPeriods.map((option) => (
              <option key={option.label} value={option.label}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon
            name="chevron-down"
            size={14}
            className="select-wrap__chevron"
          />
        </div>
      </SectionHeader>

      <ContributionHeatmap weeks={visibleWeeks} />
    </section>
  )
}
