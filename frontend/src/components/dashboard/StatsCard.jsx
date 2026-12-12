import Icon from '../icons/Icon'
import Sparkline from './Sparkline'

export default function StatsCard({ stat }) {
  const { label, value, change, icon, accent, external, points } = stat

  return (
    <article
      className={`stat-card accent-${accent} ${
        external ? 'stat-card--external' : ''
      }`}
    >
      <span className="stat-card__icon">
        <Icon name={icon} size={20} />
      </span>

      <div className="stat-card__meta">
        <span className="stat-card__value">{value}</span>
        <span className="stat-card__label">{label}</span>
      </div>

      <div className="stat-card__visual">
        {external ? (
          <a
            className="stat-card__external"
            href="https://github.com/facebook/react/stargazers"
            target="_blank"
            rel="noreferrer"
            aria-label="View stars on GitHub"
          >
            <Icon name="external-link" size={15} />
          </a>
        ) : (
          <span className="stat-card__change">
            <span aria-hidden="true">↑</span> {change}%
          </span>
        )}
        <Sparkline points={points} color="currentColor" />
      </div>
    </article>
  )
}
