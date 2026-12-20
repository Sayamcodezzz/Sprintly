import Avatar from '../dashboard/Avatar'

const STATUS_LABEL = {
  online: 'Online',
  away: 'Away',
  offline: 'Offline',
}

/**
 * A single member row with avatar, presence dot, name and status.
 */
export default function MemberItem({ member }) {
  return (
    <li className="member">
      <span className="member__avatar">
        <Avatar
          initials={member.initials}
          color={member.color}
          size={30}
          label={member.name}
        />
        <span
          className={`status-dot status-dot--${member.status}`}
          aria-hidden="true"
        />
      </span>

      <span className="member__info">
        <span className="member__name">{member.name}</span>
        <span className={`member__status member__status--${member.status}`}>
          {STATUS_LABEL[member.status] || member.status}
        </span>
      </span>
    </li>
  )
}
