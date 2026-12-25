import { useEffect, useRef } from 'react'
import ChatHeader from './ChatHeader'
import MessageList from './MessageList'
import MessageComposer from './MessageComposer'

/**
 * Center column: header, scrollable message stream and composer.
 */
export default function ChatArea({
  header,
  roomId,
  messages,
  emptyLabel,
  onSend,
  onToggleReaction,
  onAddReaction,
  onOpenNav,
  onOpenChannels,
  onOpenMembers,
  onOpenChannelDetails,
}) {
  const bodyRef = useRef(null)

  useEffect(() => {
    const body = bodyRef.current
    if (body) body.scrollTop = body.scrollHeight
  }, [messages])

  return (
    <section className="chat" aria-label={`${header.name} conversation`}>
      <ChatHeader
        {...header}
        onOpenNav={onOpenNav}
        onOpenChannels={onOpenChannels}
        onOpenMembers={onOpenMembers}
        onOpenChannelDetails={onOpenChannelDetails}
      />

      <div className="chat-body" ref={bodyRef}>
        <MessageList
          messages={messages}
          emptyLabel={emptyLabel}
          onToggleReaction={onToggleReaction}
          onAddReaction={onAddReaction}
        />
      </div>

      <MessageComposer key={roomId} onSend={onSend} />
    </section>
  )
}
