import { useLayoutEffect, useRef } from 'react'
import ChatHeader from './ChatHeader'
import MessageList from './MessageList'
import MessageComposer from './MessageComposer'
import Icon from '../icons/Icon'

const TOP_THRESHOLD = 64
const BOTTOM_THRESHOLD = 80

function readViewport(body) {
  const top = body.getBoundingClientRect().top
  const visible = Array.from(body.querySelectorAll('[data-message-id]'))
    .find((node) => node.getBoundingClientRect().bottom > top)
  return {
    anchorId: visible?.dataset.messageId || null,
    offset: visible ? visible.getBoundingClientRect().top - top : 0,
    atBottom: body.scrollHeight - body.clientHeight - body.scrollTop <= BOTTOM_THRESHOLD,
    firstId: body.querySelector('[data-message-id]')?.dataset.messageId || null,
  }
}

/**
 * Keep the first visible message at the same screen position when older
 * messages arrive. Follow live messages only when already near the bottom.
 */
export default function ChatArea({
  header,
  roomId,
  readOnly = false,
  messages,
  emptyLabel,
  hasOlder,
  historyLoading,
  loadingOlder,
  olderError,
  onLoadOlder,
  onSend,
  onToggleReaction,
  onAddReaction,
  onOpenNav,
  onOpenChannels,
  onOpenMembers,
  onOpenChannelDetails,
}) {
  const bodyRef = useRef(null)
  const viewportRef = useRef(null)

  useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const previous = viewportRef.current
    const firstId = messages[0]?.id || null
    const prepended = previous?.firstId && firstId && firstId !== previous.firstId

    if (!previous || !previous.firstId || (previous.atBottom && !prepended)) {
      body.scrollTop = body.scrollHeight
    } else if (previous.anchorId) {
      const anchor = Array.from(body.querySelectorAll('[data-message-id]'))
        .find((node) => node.dataset.messageId === previous.anchorId)
      if (anchor) {
        const offset = anchor.getBoundingClientRect().top - body.getBoundingClientRect().top
        body.scrollTop += offset - previous.offset
      }
    }
    viewportRef.current = readViewport(body)
  }, [messages, hasOlder, historyLoading, loadingOlder, olderError])

  const handleScroll = () => {
    const body = bodyRef.current
    if (!body) return
    viewportRef.current = readViewport(body)
    if (body.scrollTop <= TOP_THRESHOLD && body.scrollHeight > body.clientHeight &&
        hasOlder && !historyLoading && !loadingOlder && !olderError) {
      void onLoadOlder?.()
    }
  }

  return (
    <section className="chat" aria-label={`${header.name} conversation`}>
      <ChatHeader
        {...header}
        onOpenNav={onOpenNav}
        onOpenChannels={onOpenChannels}
        onOpenMembers={onOpenMembers}
        onOpenChannelDetails={onOpenChannelDetails}
      />

      <div className="chat-body" ref={bodyRef} onScroll={handleScroll}>
        {(hasOlder || loadingOlder || olderError) && (
          <div className="chat-history-controls">
            {olderError && <p role="alert">{olderError}</p>}
            <button type="button" className="btn chat-history-button"
              onClick={onLoadOlder} disabled={historyLoading || loadingOlder}>
              {loadingOlder ? 'Loading older messages…' : olderError ? 'Retry loading messages' : 'Load older messages'}
            </button>
          </div>
        )}
        <MessageList
          messages={messages}
          emptyLabel={emptyLabel}
          onToggleReaction={onToggleReaction}
          onAddReaction={onAddReaction}
        />
      </div>

      {readOnly ? (
        <div className="welcome-channel-notice" role="note">
          <Icon name="lock" size={17} />
          <span>This channel is read-only. Sprintly automatically welcomes new workspace members here.</span>
        </div>
      ) : <MessageComposer key={roomId} onSend={onSend} />}
    </section>
  )
}
