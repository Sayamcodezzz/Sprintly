import SectionHeader from './SectionHeader'
import PullRequestItem from './PullRequestItem'

export default function LatestPullRequests({ pullRequests }) {
  return (
    <section className="panel" aria-label="Latest pull requests">
      <SectionHeader
        icon="git-pull-request"
        title="Latest Pull Requests"
        iconClassName="accent-violet"
        actionLabel="View All"
      />

      <ul className="pr-list">
        {pullRequests.map((pullRequest) => (
          <PullRequestItem key={pullRequest.id} pullRequest={pullRequest} />
        ))}
      </ul>
    </section>
  )
}
