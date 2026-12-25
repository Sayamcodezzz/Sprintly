import Avatar from '../../dashboard/Avatar'

export default function ChannelMembersTab({ channelName, members, details }) {
  return (
    <div className="channel-tab-panel">
      <div className="channel-tab-panel__header">
        <div>
          <h3 className="channel-tab-panel__title">Members</h3>
          <p className="channel-tab-panel__subtitle">
            {details.isPrivate ? 'Only invited members and the creator have access.' : 'All workspace members have access.'}
          </p>
        </div>
      </div>
      {details.membersLoading ? <p role="status">Loading members…</p>
        : details.membersError ? <p role="alert">{details.membersError}</p>
        : <ul className="channel-member-list">
          {members.map((member) => (
            <li key={member.id} className="channel-member">
              <Avatar initials={member.initials} color={member.color} size={30} label={member.name} />
              <span className="channel-member__info">
                <span className="channel-member__name">{member.name}</span>
                <span className="channel-member__status">{member.email}</span>
              </span>
            </li>
          ))}
        </ul>}
    </div>
  )
}
