const TABS = [
  { id: 'about', label: 'About' },
  { id: 'members', label: 'Members' },
  { id: 'agents', label: 'Agents and apps' },
  { id: 'automations', label: 'Automations' },
  { id: 'tabs', label: 'Tabs' },
  { id: 'settings', label: 'Settings' },
]

/**
 * Accessible tab bar for the channel details modal.
 */
export default function ChannelModalTabs({ activeTab, onChange, memberCount }) {
  return (
    <div
      className="channel-modal-tabs"
      role="tablist"
      aria-label="Channel details sections"
    >
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`channel-tab-${tab.id}`}
          aria-selected={activeTab === tab.id}
          aria-controls={`channel-panel-${tab.id}`}
          className={`channel-modal-tab ${activeTab === tab.id ? 'is-active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          <span>{tab.label}</span>
          {tab.id === 'members' && (
            <span className="channel-modal-tab__count">{memberCount}</span>
          )}
        </button>
      ))}
    </div>
  )
}
