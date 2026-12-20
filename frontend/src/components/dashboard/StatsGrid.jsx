import StatsCard from './StatsCard'

export default function StatsGrid({ stats }) {
  return (
    <section className="stats-grid" aria-label="Project statistics">
      {stats.map((stat) => (
        <StatsCard key={stat.id} stat={stat} />
      ))}
    </section>
  )
}
