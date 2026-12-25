import Avatar from '../dashboard/Avatar'
import Icon from '../icons/Icon'

/**
 * Chat header for either a channel or a direct message.
 */
export default function ChatHeader({
  isDm,
  isPrivate,
  readOnly,
  name,
  description,
  memberCount,
  dm,
  onOpenNav,
  onOpenChannels,
  onOpenMembers,
  onOpenChannelDetails,
}) {
  return (
    <header className="chat-header">
      <div className="chat-header__mobile">
        <button
          type="button"
          className="chat-action workspace-menu"
          onClick={onOpenNav}
          aria-label="Open navigation"
        >
          <Icon name="menu" size={18} />
        </button>
        <button
          type="button"
          className="chat-action channel-toggle"
          onClick={onOpenChannels}
          aria-label="Open channels"
        >
          <Icon name="message" size={17} />
        </button>
      </div>

      <div className="chat-header__identity">
        <div className="chat-header__title-row">
          {isDm ? (
            <Avatar
              initials={dm.initials}
              color={dm.color}
              size={24}
              label={dm.name}
            />
          ) : (
            <Icon
              name={isPrivate || readOnly ? "lock" : "hash"}
              size={19}
              className="chat-header__hash"
              strokeWidth={2}
            />
          )}
          <h1 className="chat-header__title">
            {isDm ? (
              name
            ) : (
              <button
                type="button"
                className="chat-header__title-button"
                onClick={onOpenChannelDetails}
                aria-label={`Open details for ${name}`}
              >
                {name}
              </button>
            )}
          </h1>
          {readOnly && <span className="welcome-readonly-label">Read-only</span>}
          {!isDm && (
            <span className="chat-header__meta">
              <Icon name="users" size={13} />
              <span>{memberCount}</span>
            </span>
          )}
        </div>
        <p className="chat-header__desc">{description}</p>
      </div>

      <div className="chat-header__actions">
        <button type="button" className="chat-action" aria-label="Search messages">
          <Icon name="search" size={16} />
        </button>
        <button type="button" className="chat-action" aria-label="Notifications">
          <Icon name="bell" size={16} />
          <span className="chat-action__badge">3</span>
        </button>
        <button type="button" className="chat-action" aria-label="Pinned messages">
          <Icon name="pin" size={16} />
        </button>
        <button type="button" className="chat-action" aria-label="More options">
          <Icon name="more-horizontal" size={16} />
        </button>
        <button
          type="button"
          className="chat-action members-toggle"
          onClick={onOpenMembers}
          aria-label="Open members"
        >
          <Icon name="users" size={16} />
        </button>
      </div>
    </header>
  )
}
