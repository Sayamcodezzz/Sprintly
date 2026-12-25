import Avatar from '../dashboard/Avatar'
import MessageAttachment from './MessageAttachment'
import MessageReactions from './MessageReactions'

/**
 * One chat message, or a date divider when `message.type === 'divider'`.
 */
export default function MessageItem({
  message,
  onToggleReaction,
  onAddReaction,
}) {
  if (message.type === 'divider') {
    return (
      <div className="message-divider" role="separator">
        <span className="message-divider__label">{message.label}</span>
      </div>
    )
  }

  return (
    <article className="message" data-message-id={message.id}>
      <Avatar
        initials={message.author.initials}
        color={message.author.color}
        size={34}
        label={message.author.name}
        className="message__avatar"
      />

      <div className="message__main">
        <header className="message__head">
          <span className="message__author">{message.author.name}</span>
          {message.isSystem && <span className="welcome-system-label">System</span>}
          <time className="message__time">{message.time}</time>
        </header>

        <p className="message__text">{message.content}</p>

        <MessageAttachment attachment={message.attachment} />

        {message.reactions?.length > 0 && (
          <MessageReactions
            messageId={message.id}
            reactions={message.reactions}
            onToggle={onToggleReaction}
            onAdd={onAddReaction}
          />
        )}
      </div>
    </article>
  )
}
