import Avatar from './Avatar'

export default function PullRequestItem({ pullRequest }) {
  const { title, number, author, time, status, avatar } = pullRequest

  return (
    <li className="pr">
      <Avatar {...avatar} size={26} label={author} />

      <div className="pr__body">
        <p className="pr__title">{title}</p>
        <p className="pr__meta">
          #{number} <span aria-hidden="true">·</span> by {author}{' '}
          <span aria-hidden="true">·</span> {time}
        </p>
      </div>

      <span className={`badge badge--${status.toLowerCase()}`}>{status}</span>
    </li>
  )
}
