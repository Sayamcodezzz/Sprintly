import Icon from '../icons/Icon'
import ChannelItem from './ChannelItem'
import DirectMessages from './DirectMessages'

/**
 * Middle navigation column: workspace title, channel search, channels and
 * direct messages.
 */
export default function ChannelSidebar({
  workspaceName,
  channels,
  activeChannelId,
  directMessages,
  activeDmId,
  query,
  onQueryChange,
  onSelectChannel,
  onSelectDm,
  onAddChannel,
  onAddDm,
  onSeeAllDms,
  open = false,
  onClose,
}) {
  const normalizedQuery = query.trim().toLowerCase()
  const filteredChannels = channels.filter((channel) =>
    channel.name.toLowerCase().includes(normalizedQuery),
  )

  return (
    <aside
      className={`channel-sidebar ${open ? 'is-open' : ''}`}
      aria-label="Workspace channels"
    >
      <div className="channel-sidebar__header">
        <h2 className="channel-sidebar__title">{workspaceName}</h2>
        <button
          type="button"
          className="channel-sidebar__close"
          onClick={onClose}
          aria-label="Close channels"
        >
          <Icon name="x" size={16} />
        </button>
      </div>

      <label className="channel-search">
        <Icon name="search" size={14} className="channel-search__icon" />
        <input
          type="text"
          className="channel-search__input"
          placeholder="Search channels..."
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        <kbd className="channel-search__kbd">⌘ K</kbd>
      </label>

      <section className="channel-section" aria-labelledby="channels-heading">
        <div className="channel-section__header">
          <h3 className="channel-section__title" id="channels-heading">
            Channels
          </h3>
          <button
            type="button"
            className="channel-add channel-add--accent"
            onClick={onAddChannel}
            aria-label="Add channel"
            aria-haspopup="dialog"
          >
            <Icon name="plus" size={13} />
          </button>
        </div>

        <ul className="channel-list">
          {filteredChannels.map((channel) => (
            <ChannelItem
              key={channel.id}
              channel={channel}
              active={!activeDmId && activeChannelId === channel.id}
              onClick={() => {
                onSelectChannel(channel.id)
                onClose?.()
              }}
            />
          ))}
          {filteredChannels.length === 0 && (
            <li className="channel-empty">No channels found</li>
          )}
        </ul>
      </section>

      {directMessages.length > 0 && (
        <DirectMessages
          items={directMessages}
          activeId={activeDmId}
          onSelect={(id) => {
            onSelectDm(id)
            onClose?.()
          }}
          onAdd={onAddDm}
          onSeeAll={onSeeAllDms}
        />
      )}
    </aside>
  )
}
