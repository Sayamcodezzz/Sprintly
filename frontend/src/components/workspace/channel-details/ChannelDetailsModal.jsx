import { useEffect, useState } from 'react'
import ChannelModalHeader from './ChannelModalHeader'
import ChannelModalTabs from './ChannelModalTabs'
import ChannelAboutTab from './ChannelAboutTab'
import ChannelMembersTab from './ChannelMembersTab'
import ChannelAgentsTab from './ChannelAgentsTab'
import ChannelAutomationsTab from './ChannelAutomationsTab'
import ChannelTabsTab from './ChannelTabsTab'
import ChannelSettingsTab from './ChannelSettingsTab'

/**
 * Centered channel details dialog. Owns the active tab and delegates each
 * tab's content to a focused component.
 */
export default function ChannelDetailsModal({
  channel,
  details,
  members,
  onClose,
  onRenameChannel,
  onUpdateDetails,
}) {
  const [activeTab, setActiveTab] = useState('about')

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  const renderTab = () => {
    switch (activeTab) {
      case 'members':
        return (
          <ChannelMembersTab
            channelName={channel.name}
            members={members}
            details={details}
            onUpdateDetails={onUpdateDetails}
          />
        )
      case 'agents':
        return (
          <ChannelAgentsTab
            details={details}
            onUpdateDetails={onUpdateDetails}
          />
        )
      case 'automations':
        return (
          <ChannelAutomationsTab
            details={details}
            onUpdateDetails={onUpdateDetails}
          />
        )
      case 'tabs':
        return (
          <ChannelTabsTab details={details} onUpdateDetails={onUpdateDetails} />
        )
      case 'settings':
        return (
          <ChannelSettingsTab
            channel={channel}
            details={details}
            onUpdateDetails={onUpdateDetails}
          />
        )
      case 'about':
      default:
        return (
          <ChannelAboutTab
            channel={channel}
            details={details}
            onRenameChannel={onRenameChannel}
            onUpdateDetails={onUpdateDetails}
          />
        )
    }
  }

  return (
    <div
      className="channel-modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="channel-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="channel-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <ChannelModalHeader
          channel={channel}
          details={details}
          onClose={onClose}
          onUpdateDetails={onUpdateDetails}
        />

        <ChannelModalTabs
          activeTab={activeTab}
          onChange={setActiveTab}
          memberCount={details.memberCount}
        />

        <div
          className="channel-modal__body"
          role="tabpanel"
          id={`channel-panel-${activeTab}`}
          aria-labelledby={`channel-tab-${activeTab}`}
        >
          {renderTab()}
        </div>
      </div>
    </div>
  )
}
