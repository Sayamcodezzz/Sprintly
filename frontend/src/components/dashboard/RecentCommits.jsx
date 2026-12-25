import SectionHeader from './SectionHeader'
import CommitItem from './CommitItem'

export default function RecentCommits({ commits }) {
  return (
    <section className="panel" aria-label="Recent commits">
      <SectionHeader
        icon="code"
        title="Recent Commits"
        iconClassName="accent-purple"
        actionLabel="View All"
      />

      <ul className="commit-list">
        {commits.map((commit) => (
          <CommitItem key={commit.id} commit={commit} />
        ))}
      </ul>
    </section>
  )
}
