import Avatar from './Avatar'

export default function ContributorItem({ contributor, percent }) {
  const { username, commits, avatar, accent } = contributor

  return (
    <li className={`contributor accent-${accent}`}>
      <Avatar
        {...avatar}
        size={30}
        label={username}
        className="contributor__avatar"
      />

      <span className="contributor__name">{username}</span>
      <span className="contributor__commits">{commits} commits</span>

      <span
        className="contributor__bar"
        role="img"
        aria-label={`${username} contributed ${percent}% of the top contributor's commits`}
      >
        <span
          className="contributor__bar-fill"
          style={{ width: `${percent}%` }}
        />
      </span>
    </li>
  )
}
