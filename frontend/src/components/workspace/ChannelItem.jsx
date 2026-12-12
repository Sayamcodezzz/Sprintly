import Icon from '../icons/Icon'

/**
 * A single channel row in the channel sidebar.
 */
export default function ChannelItem({ channel, active, onClick }) {
  const hasUnread = channel.unread > 0

  return (
    <li>
      <button
        type="button"
        className={`channel-item ${active ? 'is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
        onClick={onClick}
      >
        <Icon
          name={channel.icon || 'hash'}
          size={15}
          className="channel-item__icon"
        />
        <span className="channel-item__name">{channel.name}</span>
        {hasUnread && (
          <span className="channel-item__badge" aria-label={`${channel.unread} unread`}>
            {channel.unread}
          </span>
        )}
      </button>
    </li>
  )
}
