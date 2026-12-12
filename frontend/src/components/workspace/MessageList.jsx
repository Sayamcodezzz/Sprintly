import MessageItem from './MessageItem'

/**
 * Renders the message stream for the active channel or DM.
 */
export default function MessageList({
  messages,
  emptyLabel,
  onToggleReaction,
  onAddReaction,
}) {
  if (!messages.length) {
    return (
      <div className="message-empty">
        <span className="message-empty__icon">💬</span>
        <p>{emptyLabel}</p>
      </div>
    )
  }

  return (
    <div className="message-list">
      {messages.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          onToggleReaction={onToggleReaction}
          onAddReaction={onAddReaction}
        />
      ))}
    </div>
  )
}
