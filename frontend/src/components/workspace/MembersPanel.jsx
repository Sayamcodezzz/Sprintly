import Icon from '../icons/Icon'
import MemberItem from './MemberItem'

/**
 * Right column limited to the members section: heading, view-all action,
 * member rows and the remaining-members count.
 */
export default function MembersPanel({
  members,
  expanded,
  onToggleExpanded,
  open = false,
  onClose,
}) {
  const visibleMembers = expanded ? members : members.slice(0, 5)
  const remaining = members.length - visibleMembers.length

  return (
    <aside
      className={`members-panel ${open ? 'is-open' : ''}`}
      aria-label="Channel members"
    >
      <div className="members-panel__header">
        <h2 className="members-panel__title">Members</h2>

        <div className="members-panel__header-actions">
          <button
            type="button"
            className="members-panel__link"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Show less' : 'View all'}</span>
            <Icon name="arrow-right" size={12} />
          </button>
          <button
            type="button"
            className="members-panel__close"
            onClick={onClose}
            aria-label="Close members"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      </div>

      <ul className="member-list">
        {visibleMembers.map((member) => (
          <MemberItem key={member.id} member={member} />
        ))}
      </ul>

      {!expanded && remaining > 0 && (
        <button
          type="button"
          className="members-panel__more"
          onClick={onToggleExpanded}
        >
          + {remaining} more
        </button>
      )}
    </aside>
  )
}
