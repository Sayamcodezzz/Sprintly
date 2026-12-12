import Avatar from './Avatar'
import Icon from '../icons/Icon'

export default function CommitItem({ commit }) {
  const { message, author, time, sha, avatar } = commit

  return (
    <li className="commit">
      <Avatar {...avatar} size={26} label={author} />

      <div className="commit__body">
        <p className="commit__message">{message}</p>
        <p className="commit__meta">
          by {author} <span aria-hidden="true">·</span> {time}
        </p>
      </div>

      <code className="commit__sha">{sha}</code>

      <a
        className="commit__link"
        href={`https://github.com/facebook/react/commit/${sha}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open commit ${sha} on GitHub`}
      >
        <Icon name="external-link" size={14} />
      </a>
    </li>
  )
}
