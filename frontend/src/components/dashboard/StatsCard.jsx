import Icon from '../icons/Icon'

export default function StatsCard({ stat }) {
  const { label, value, icon, accent } = stat

  return (
    <article className={`stat-card accent-${accent}`}>
      <span className="stat-card__icon">
        <Icon name={icon} size={20} />
      </span>
      <div className="stat-card__meta">
        <span className="stat-card__value">{value ?? '—'}</span>
        <span className="stat-card__label">{label}</span>
      </div>
    </article>
  )
}
