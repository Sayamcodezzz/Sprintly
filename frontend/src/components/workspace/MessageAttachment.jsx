import Icon from '../icons/Icon'

/**
 * Rich link previews attached to a message: GitHub pull requests and
 * deployment links.
 */
export default function MessageAttachment({ attachment }) {
  if (!attachment) return null

  const isGithub = attachment.type === 'github'

  return (
    <div className={`attachment ${isGithub ? '' : 'attachment--deployment'}`}>
      <div className="attachment__body">
        <span
          className={`attachment__icon ${
            isGithub ? 'attachment__icon--github' : 'attachment__icon--deploy'
          }`}
        >
          <Icon name={isGithub ? 'github' : 'triangle'} size={isGithub ? 20 : 16} />
        </span>

        <div className="attachment__content">
          <span className="attachment__title">{attachment.title}</span>
          <span className="attachment__subtitle">{attachment.subtitle}</span>
        </div>

        <a
          className="attachment__link"
          href={attachment.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${attachment.title}`}
        >
          <Icon name="external-link" size={14} />
        </a>
      </div>
    </div>
  )
}
