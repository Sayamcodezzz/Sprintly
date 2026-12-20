import { useState } from 'react'
import WorkspaceLayout from '../components/workspace/WorkspaceLayout'
import ChannelDetailsModal from '../components/workspace/channel-details/ChannelDetailsModal'
import { navItems } from '../data/dashboardData'
import {
  workspaceName,
  channelsSeed,
  channelInfo,
  channelDetailsSeed,
  createEmptyChannelDetails,
  directMessagesSeed,
  members,
  messagesSeed,
  currentUser,
} from '../data/workspaceData'

const slugify = (value) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^#/, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

const nowLabel = () =>
  new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })

/**
 * Workspace page. Owns the interactive demo state (selection, messages,
 * reactions, drawers) and passes everything down as props.
 */
export default function Workspace({ onNavigate, activeWorkspace }) {
  const [navOpen, setNavOpen] = useState(false)
  const [channelsOpen, setChannelsOpen] = useState(false)

  const [channels, setChannels] = useState(channelsSeed)
  const [directMessages, setDirectMessages] = useState(directMessagesSeed)
  const [showAllDms, setShowAllDms] = useState(false)
  const [channelQuery, setChannelQuery] = useState('')
  const [activeChannelId, setActiveChannelId] = useState('general')
  const [activeDmId, setActiveDmId] = useState(null)
  const [messagesByChat, setMessagesByChat] = useState(messagesSeed)
  const [channelDetails, setChannelDetails] = useState(channelDetailsSeed)
  const [channelDetailsOpen, setChannelDetailsOpen] = useState(false)

  const activeChannel =
    channels.find((channel) => channel.id === activeChannelId) || channels[0]
  const activeDetails = activeChannel
    ? channelDetails[activeChannel.id]
    : null

  const allDmItems = showAllDms
    ? members.map((member) => {
        const existing = directMessages.find((dm) => dm.name === member.name)
        return (
          existing || {
            id: `dm-${member.id}`,
            name: member.name,
            initials: member.initials,
            color: member.color,
            status: member.status,
          }
        )
      })
    : directMessages

  const activeDm = allDmItems.find((dm) => dm.id === activeDmId)
  const activeKey = activeDm ? activeDm.id : activeChannelId
  const messages = messagesByChat[activeKey] || []

  const info = activeDetails
    ? {
        description: activeDetails.description,
        memberCount: activeDetails.memberCount,
      }
    : channelInfo[activeChannel?.name] || {
        description: '',
        memberCount: 0,
      }

  const header = activeDm
    ? {
        isDm: true,
        name: activeDm.name,
        description: `Direct message with ${activeDm.name}`,
        memberCount: 0,
        dm: activeDm,
      }
    : {
        isDm: false,
        name: activeChannel?.name || '',
        description: info.description,
        memberCount: info.memberCount,
      }

  const emptyLabel = activeDm
    ? `This is the beginning of your conversation with ${activeDm.name}.`
    : `No messages yet. Start the conversation in #${activeChannel?.name}.`

  const selectChannel = (id) => {
    setActiveChannelId(id)
    setActiveDmId(null)
  }

  const toggleAllDms = () => {
    if (
      showAllDms &&
      activeDmId &&
      !directMessages.some((dm) => dm.id === activeDmId)
    ) {
      setActiveDmId(null)
    }
    setShowAllDms((value) => !value)
  }

  const addChannel = (rawName) => {
    const name = slugify(rawName)
    if (!name) return
    const existing = channels.find((channel) => channel.name === name)
    if (existing) {
      selectChannel(existing.id)
      return
    }
    const channel = { id: name, name, unread: 0 }
    setChannels((current) => [...current, channel])
    setChannelDetails((current) => ({
      ...current,
      [channel.id]: createEmptyChannelDetails(name),
    }))
    selectChannel(channel.id)
  }

  const renameChannel = (id, name) => {
    const nextName = name.trim()
    if (!nextName) return
    setChannels((current) =>
      current.map((channel) =>
        channel.id === id ? { ...channel, name: nextName } : channel,
      ),
    )
  }

  const updateChannelDetails = (id, patch) => {
    setChannelDetails((current) => ({
      ...current,
      [id]: {
        ...(current[id] || createEmptyChannelDetails('')),
        ...patch,
      },
    }))
  }

  const addDm = () => {
    const existingNames = new Set(directMessages.map((dm) => dm.name))
    const candidate = members.find((member) => !existingNames.has(member.name))
    if (!candidate) {
      setShowAllDms(true)
      return
    }
    const dm = {
      id: `dm-${candidate.id}`,
      name: candidate.name,
      initials: candidate.initials,
      color: candidate.color,
      status: candidate.status,
    }
    setDirectMessages((current) => [...current, dm])
    setActiveDmId(dm.id)
  }

  const updateMessage = (messageId, updater) => {
    setMessagesByChat((current) => ({
      ...current,
      [activeKey]: (current[activeKey] || []).map((message) =>
        message.id === messageId ? updater(message) : message,
      ),
    }))
  }

  const toggleReaction = (messageId, emoji) => {
    updateMessage(messageId, (message) => {
      const reactions = message.reactions || []
      const existing = reactions.find((reaction) => reaction.emoji === emoji)
      if (!existing) {
        return {
          ...message,
          reactions: [...reactions, { emoji, count: 1, active: true }],
        }
      }
      return {
        ...message,
        reactions: reactions.map((reaction) =>
          reaction.emoji === emoji
            ? {
                ...reaction,
                active: !reaction.active,
                count: Math.max(
                  0,
                  reaction.count + (reaction.active ? -1 : 1),
                ),
              }
            : reaction,
        ),
      }
    })
  }

  const addReaction = (messageId, emoji) => {
    updateMessage(messageId, (message) => {
      const reactions = message.reactions || []
      const existing = reactions.find((reaction) => reaction.emoji === emoji)
      if (!existing) {
        return {
          ...message,
          reactions: [...reactions, { emoji, count: 1, active: true }],
        }
      }
      return {
        ...message,
        reactions: reactions.map((reaction) =>
          reaction.emoji === emoji
            ? { ...reaction, count: reaction.count + 1 }
            : reaction,
        ),
      }
    })
  }

  const sendMessage = (text) => {
    const message = {
      id: `local-${Date.now()}`,
      author: currentUser,
      time: nowLabel(),
      content: text,
    }
    setMessagesByChat((current) => ({
      ...current,
      [activeKey]: [...(current[activeKey] || []), message],
    }))
  }

  return (
    <>
      <WorkspaceLayout
        navItems={navItems}
        onNavigate={onNavigate}
        navOpen={navOpen}
        onOpenNav={() => setNavOpen(true)}
        onCloseNav={() => setNavOpen(false)}
        channelsOpen={channelsOpen}
        onOpenChannels={() => setChannelsOpen(true)}
        onCloseChannels={() => setChannelsOpen(false)}
        channelSidebarProps={{
          workspaceName: activeWorkspace?.workspaceName || activeWorkspace?.name || workspaceName,
          channels,
          activeChannelId,
          directMessages: allDmItems,
          activeDmId,
          query: channelQuery,
          onQueryChange: setChannelQuery,
          onSelectChannel: selectChannel,
          onSelectDm: setActiveDmId,
          onAddChannel: addChannel,
          onAddDm: addDm,
          onSeeAllDms: toggleAllDms,
        }}
        chatProps={{
          header,
          messages,
          emptyLabel,
          onSend: sendMessage,
          onToggleReaction: toggleReaction,
          onAddReaction: addReaction,
          onOpenChannelDetails: () => setChannelDetailsOpen(true),
        }}
      />

      {channelDetailsOpen && !activeDm && activeChannel && activeDetails && (
        <ChannelDetailsModal
          channel={activeChannel}
          details={activeDetails}
          members={members}
          onClose={() => setChannelDetailsOpen(false)}
          onRenameChannel={(name) => renameChannel(activeChannel.id, name)}
          onUpdateDetails={(patch) =>
            updateChannelDetails(activeChannel.id, patch)
          }
        />
      )}
    </>
  )
}
