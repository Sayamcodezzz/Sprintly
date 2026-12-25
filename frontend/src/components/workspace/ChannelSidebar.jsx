import { useState } from 'react'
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
  const [addingChannel, setAddingChannel] = useState(false)
  const [newChannel, setNewChannel] = useState('')

  const normalizedQuery = query.trim().toLowerCase()
  const filteredChannels = channels.filter((channel) =>
    channel.name.toLowerCase().includes(normalizedQuery),
  )

  const submitChannel = (event) => {
    event.preventDefault()
    const name = newChannel.trim().replace(/^#/, '')
    if (!name) return
    onAddChannel(name)
    setNewChannel('')
    setAddingChannel(false)
  }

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
            onClick={() => setAddingChannel((value) => !value)}
            aria-label="Add channel"
            aria-expanded={addingChannel}
          >
            <Icon name="plus" size={13} />
          </button>
        </div>

        {addingChannel && (
          <form className="channel-new" onSubmit={submitChannel}>
            <span className="channel-new__hash">#</span>
            <input
              autoFocus
              className="channel-new__input"
              placeholder="new-channel"
              value={newChannel}
              onChange={(event) => setNewChannel(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setAddingChannel(false)
                  setNewChannel('')
                }
              }}
            />
          </form>
        )}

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
