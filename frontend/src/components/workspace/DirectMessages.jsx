import Avatar from '../dashboard/Avatar'
import Icon from '../icons/Icon'

/**
 * Direct message list shown below the channels.
 */
export default function DirectMessages({
  items,
  activeId,
  onSelect,
  onAdd,
  onSeeAll,
}) {
  return (
    <section className="channel-section" aria-labelledby="dm-heading">
      <div className="channel-section__header">
        <h3 className="channel-section__title" id="dm-heading">
          Direct Messages
        </h3>
        <button
          type="button"
          className="channel-add"
          onClick={onAdd}
          aria-label="Start a direct message"
        >
          <Icon name="plus" size={14} />
        </button>
      </div>

      <ul className="dm-list">
        {items.map((dm) => {
          const active = activeId === dm.id
          return (
            <li key={dm.id}>
              <button
                type="button"
                className={`dm-item ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelect(dm.id)}
              >
                <span className="dm-item__avatar">
                  <Avatar
                    initials={dm.initials}
                    color={dm.color}
                    size={24}
                    label={dm.name}
                  />
                  <span
                    className={`status-dot status-dot--${dm.status}`}
                    aria-hidden="true"
                  />
                </span>
                <span className="dm-item__name">{dm.name}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <button type="button" className="dm-see-all" onClick={onSeeAll}>
        <Icon name="plus" size={13} />
        <span>See all DM&apos;s</span>
      </button>
    </section>
  )
}
