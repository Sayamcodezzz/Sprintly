import { useState } from 'react'
import Avatar from '../../dashboard/Avatar'
import Icon from '../../icons/Icon'

const STATUS_LABEL = {
  online: 'Online',
  away: 'Away',
  offline: 'Offline',
}

/**
 * Members tab: current channel members and a frontend-only add flow.
 */
export default function ChannelMembersTab({
  channelName,
  members,
  details,
  onUpdateDetails,
}) {
  const [adding, setAdding] = useState(false)
  const memberIds = details.memberIds || []
  const channelMembers = memberIds
    .map((id) => members.find((member) => member.id === id))
    .filter(Boolean)
  const available = members.filter((member) => !memberIds.includes(member.id))

  const addMember = (member) => {
    onUpdateDetails({
      memberIds: [...memberIds, member.id],
      memberCount: memberIds.length + 1,
    })
  }

  return (
    <div className="channel-tab-panel">
      <div className="channel-tab-panel__header">
        <div>
          <h3 className="channel-tab-panel__title">Members</h3>
          <p className="channel-tab-panel__subtitle">
            {channelMembers.length} people in #{channelName}
          </p>
        </div>
        <button
          type="button"
          className="channel-btn channel-btn--secondary"
          onClick={() => setAdding((value) => !value)}
          aria-expanded={adding}
        >
          <Icon name="plus" size={13} />
          <span>Add members</span>
        </button>
      </div>

      {adding && (
        <div className="channel-add-members">
          <div className="channel-add-members__header">
            <span>Add people to #{channelName}</span>
            <button
              type="button"
              className="channel-add-members__close"
              onClick={() => setAdding(false)}
              aria-label="Close add members"
            >
              <Icon name="x" size={13} />
            </button>
          </div>

          {available.length ? (
            <div className="channel-add-members__list">
              {available.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  className="channel-add-member"
                  onClick={() => addMember(member)}
                >
                  <Avatar
                    initials={member.initials}
                    color={member.color}
                    size={24}
                    label={member.name}
                  />
                  <span>{member.name}</span>
                  <Icon name="plus" size={12} />
                </button>
              ))}
            </div>
          ) : (
            <p className="channel-add-members__empty">
              Everyone is already in this channel.
            </p>
          )}
        </div>
      )}

      <ul className="channel-member-list">
        {channelMembers.map((member) => (
          <li key={member.id} className="channel-member">
            <span className="channel-member__avatar">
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
            <span className="channel-member__info">
              <span className="channel-member__name">{member.name}</span>
              <span
                className={`channel-member__status channel-member__status--${member.status}`}
              >
                {STATUS_LABEL[member.status] || member.status}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
