import Sidebar from '../dashboard/Sidebar'
import ChannelSidebar from './ChannelSidebar'
import ChatArea from './ChatArea'

/**
 * Workspace shell: main navigation, channel list and chat.
 * On smaller screens the extra columns become drawers.
 */
export default function WorkspaceLayout({
  navItems,
  onNavigate,
  navOpen,
  onOpenNav,
  onCloseNav,
  channelsOpen,
  onOpenChannels,
  onCloseChannels,
  channelSidebarProps,
  chatProps,
}) {
  return (
    <div className="app workspace-app">
      <div className="app-shell workspace-shell">
        <Sidebar
          items={navItems}
          active="workspace"
          onNavigate={onNavigate}
          open={navOpen}
          onClose={onCloseNav}
        />

        {(navOpen || channelsOpen) && (
          <div
            className="workspace-scrim"
            onClick={() => {
              onCloseNav()
              onCloseChannels()
            }}
            aria-hidden="true"
          />
        )}

        <ChannelSidebar
          {...channelSidebarProps}
          open={channelsOpen}
          onClose={onCloseChannels}
        />

        <ChatArea key={chatProps.roomId || 'no-room'}
          {...chatProps}
          onOpenNav={onOpenNav}
          onOpenChannels={onOpenChannels}
        />
      </div>
    </div>
  )
}
