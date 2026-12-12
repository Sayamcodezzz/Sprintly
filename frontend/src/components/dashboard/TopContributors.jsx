import SectionHeader from './SectionHeader'
import ContributorItem from './ContributorItem'

export default function TopContributors({ contributors }) {
  const maxCommits = Math.max(
    ...contributors.map((contributor) => contributor.commits),
    1
  )

  return (
    <section className="panel" aria-label="Top contributors">
      <SectionHeader
        icon="trophy"
        title="Top Contributors"
        iconClassName="accent-yellow"
        actionLabel="View All"
      />

      <ul className="contributor-list">
        {contributors.map((contributor) => (
          <ContributorItem
            key={contributor.id}
            contributor={contributor}
            percent={Math.round((contributor.commits / maxCommits) * 100)}
          />
        ))}
      </ul>
    </section>
  )
}
