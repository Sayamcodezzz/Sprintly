import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import WorkspaceLayout from '../components/workspace/WorkspaceLayout'
import ChannelDetailsModal from '../components/workspace/channel-details/ChannelDetailsModal'
import { navItems } from '../data/dashboardData'
import {
  channelDetailsSeed,
  createEmptyChannelDetails,
  members,
} from '../data/workspaceData'
import { apiRequest, getAccessToken } from '../api'
import { createWorkspaceSocket } from '../services/workspace-socket.service'

const slugify = (value) =>
  value.trim().toLowerCase().replace(/^#/, '').replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')

const initialsFor = (name = 'User') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

const normalizeMessage = (message) => {
  const sender = message.sender?.user || message.sender || {}
  const name = sender.name || 'Workspace member'
  const createdAt = message.createdAt ? new Date(message.createdAt) : new Date()
  return {
    id: message.id,
    content: message.content,
    author: {
      name,
      initials: initialsFor(name),
      color: '#7c8cf8',
      avatar: sender.avatar || null,
    },
    time: createdAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    createdAt: createdAt.toISOString(),
  }
}

export default function Workspace({ onNavigate, activeWorkspace }) {
  const [navOpen, setNavOpen] = useState(false)
  const [channelsOpen, setChannelsOpen] = useState(false)
  const [channels, setChannels] = useState([])
  const [activeChannelId, setActiveChannelId] = useState(null)
  const [channelQuery, setChannelQuery] = useState('')
  const [messagesByChat, setMessagesByChat] = useState({})
  const [channelDetailsOpen, setChannelDetailsOpen] = useState(false)
  const [channelDetails, setChannelDetails] = useState(channelDetailsSeed)
  const [connectionStatus, setConnectionStatus] = useState('connecting')
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [error, setError] = useState('')
  const socketRef = useRef(null)
  const activeRoomRef = useRef(null)
  const messagesRef = useRef({})
  const retryDraftRef = useRef(null)
  const historyGeneration = useRef(0)
  const historyAnchors = useRef({})

  const activeChannel = channels.find((room) => room.id === activeChannelId) || null
  const activeDetails = activeChannel
    ? channelDetails[activeChannel.name] || createEmptyChannelDetails(activeChannel.name)
    : null
  const messages = activeChannel ? messagesByChat[activeChannel.id] || [] : []

  const mergeMessages = useCallback((roomId, incoming) => {
    const merged = new Map((messagesRef.current[roomId] || []).map((message) => [message.id, message]))
    for (const message of incoming) {
      const normalized = normalizeMessage(message)
      merged.set(normalized.id, normalized)
    }
    const ordered = [...merged.values()].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
    messagesRef.current = { ...messagesRef.current, [roomId]: ordered }
    setMessagesByChat(messagesRef.current)
  }, [])

  // On rejoin, page back until we reach a message already known to this client.
  // A first visit loads the latest 50 messages; reconnects recover any missed pages.
  const loadHistory = useCallback(async (roomId) => {
    const generation = ++historyGeneration.current
    const hasAnchor = Object.hasOwn(historyAnchors.current, roomId)
    const anchor = historyAnchors.current[roomId]
    let newest = null
    let cursor = null
    try {
      do {
        const query = new URLSearchParams({ limit: '50' })
        if (cursor) query.set('cursor', cursor)
        const result = await apiRequest(
          `/api/workspaces/${activeWorkspace.id}/rooms/${roomId}/messages?${query}`,
          { authenticated: true },
        )
        if (generation !== historyGeneration.current || activeRoomRef.current !== roomId) return
        const history = result.data?.messages || []
        if (!cursor) newest = history.at(-1)?.id || null
        mergeMessages(roomId, history)
        if (!hasAnchor || history.some((message) => message.id === anchor)) break
        const next = result.data?.pagination?.nextCursor
        if (!next || next === cursor) break
        cursor = next
      } while (cursor)
      historyAnchors.current[roomId] = newest
    } catch (err) {
      if (generation === historyGeneration.current) setError(err.message || 'Unable to load messages for this room.')
    }
  }, [activeWorkspace.id, mergeMessages])

  // Load the real rooms belonging to the selected workspace.
  useEffect(() => {
    let cancelled = false
    const loadRooms = async () => {
      if (!activeWorkspace?.id) {
        setChannels([])
        setLoadingRooms(false)
        setError('Select a workspace to open its conversations.')
        return
      }
      setLoadingRooms(true)
      setError('')
      try {
        const result = await apiRequest(`/api/workspaces/${activeWorkspace.id}/rooms`, { authenticated: true })
        if (cancelled) return
        const rooms = (result.data || []).map((room) => ({
          ...room,
          icon: room.type === 'PRIVATE' ? 'lock' : 'hash',
        }))
        setChannels(rooms)
        setActiveChannelId((current) =>
          current && rooms.some((room) => room.id === current) ? current : rooms[0]?.id || null,
        )
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load workspace rooms.')
      } finally {
        if (!cancelled) setLoadingRooms(false)
      }
    }
    void loadRooms()
    return () => { cancelled = true }
  }, [activeWorkspace?.id])

  // Authenticate on every connection using the latest refreshed access token.
  useEffect(() => {
    const client = createWorkspaceSocket({
      getToken: async () => {
        await apiRequest(`/api/workspaces/${activeWorkspace.id}/rooms`, { authenticated: true })
        return getAccessToken()
      },
      onStatus: setConnectionStatus,
      onEvent: (payload) => {
        if (payload.event === 'NEW_MESSAGE' && payload.data?.roomId) {
          mergeMessages(payload.data.roomId, [payload.data])
        } else if (payload.event === 'MESSAGE_SENT' && payload.data?.message) {
          mergeMessages(payload.data.roomId, [payload.data.message])
        } else if (payload.event === 'JOIN_ROOM_SUCCESS' && payload.data?.roomId === activeRoomRef.current) {
          setError('')
          void loadHistory(payload.data.roomId)
        } else if (payload.event === 'ERROR') {
          setError(payload.data?.message || 'A realtime operation failed.')
        }
      },
    })
    socketRef.current = client
    if (activeRoomRef.current) client.setActiveRoom({ workspaceId: activeWorkspace.id, roomId: activeRoomRef.current })
    return () => {
      historyGeneration.current += 1
      client.close()
      if (socketRef.current === client) socketRef.current = null
    }
  }, [activeWorkspace.id, mergeMessages, loadHistory])

  useEffect(() => {
    activeRoomRef.current = activeChannelId
    if (!activeChannelId) return
    socketRef.current?.setActiveRoom({ workspaceId: activeWorkspace.id, roomId: activeChannelId })
    void loadHistory(activeChannelId)
    return () => { historyGeneration.current += 1 }
  }, [activeWorkspace.id, activeChannelId, loadHistory])

  const selectChannel = (id) => {
    setActiveChannelId(id)
    setChannelDetailsOpen(false)
    setError('')
  }

  const addChannel = async (rawName) => {
    const name = slugify(rawName)
    if (!name || !activeWorkspace?.id) return
    const existing = channels.find((channel) => channel.name === name)
    if (existing) {
      selectChannel(existing.id)
      return
    }
    try {
      const result = await apiRequest(`/api/workspaces/${activeWorkspace.id}/rooms`, {
        method: 'POST',
        authenticated: true,
        body: { name, type: 'PUBLIC' },
      })
      const room = {
        ...result.data,
        icon: result.data.type === 'PRIVATE' ? 'lock' : 'hash',
      }
      setChannels((current) => [...current, room])
      setActiveChannelId(room.id)
      setError('')
    } catch (err) {
      setError(err.message || 'Unable to create this channel.')
    }
  }

  const sendMessage = async (text) => {
    if (!activeChannel || !socketRef.current?.isConnected()) {
      setError('Realtime chat is connecting. Please try again in a moment.')
      return false
    }
    if (text.length > 5000) {
      setError('Message must contain at most 5000 characters.')
      return false
    }
    const previous = retryDraftRef.current
    const id = previous?.roomId === activeChannel.id && previous?.content === text
      ? previous.id : crypto.randomUUID()
    retryDraftRef.current = { roomId: activeChannel.id, content: text, id }
    try {
      await socketRef.current.sendMessage({
        workspaceId: activeWorkspace.id,
        roomId: activeChannel.id,
        content: text,
        clientMessageId: id,
      })
      retryDraftRef.current = null
      setError('')
      return true
    } catch (err) {
      setError(err.message || 'Message not confirmed. Retry the same draft.')
      return false
    }
  }

  const updateChannelDetails = (patch) => {
    if (!activeChannel) return
    setChannelDetails((current) => ({
      ...current,
      [activeChannel.name]: {
        ...(current[activeChannel.name] || createEmptyChannelDetails(activeChannel.name)),
        ...patch,
      },
    }))
  }

  const renameChannel = async (name) => {
    if (!activeChannel || !activeWorkspace?.id) return
    try {
      const result = await apiRequest(
        `/api/workspaces/${activeWorkspace.id}/rooms/${activeChannel.id}`,
        { method: 'PATCH', authenticated: true, body: { name } },
      )
      const updatedRoom = {
        ...result.data,
        icon: result.data.type === 'PRIVATE' ? 'lock' : 'hash',
      }
      setChannels((current) => current.map((room) =>
        room.id === updatedRoom.id ? { ...room, ...updatedRoom } : room,
      ))
      setChannelDetails((current) => ({
        ...current,
        [updatedRoom.name]: current[activeChannel.name] || createEmptyChannelDetails(updatedRoom.name),
      }))
      setError('')
    } catch (err) {
      setError(err.message || 'Unable to rename this channel.')
    }
  }

  const header = useMemo(() => ({
    isDm: false,
    name: activeChannel?.name || (loadingRooms ? 'Loading rooms…' : 'No room selected'),
    description: error || (connectionStatus === 'connected' ? 'Realtime connection active' : `Realtime ${connectionStatus}`),
    memberCount: activeChannel?._count?.members || 0,
  }), [activeChannel, connectionStatus, error, loadingRooms])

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
          workspaceName: activeWorkspace?.workspaceName || activeWorkspace?.name || 'Workspace',
          channels,
          activeChannelId,
          directMessages: [],
          activeDmId: null,
          query: channelQuery,
          onQueryChange: setChannelQuery,
          onSelectChannel: selectChannel,
          onSelectDm: () => {},
          onAddChannel: addChannel,
          onAddDm: () => {},
          onSeeAllDms: () => {},
        }}
        chatProps={{
          header,
          roomId: activeChannelId,
          messages,
          emptyLabel: loadingRooms
            ? 'Loading workspace rooms…'
            : activeChannel
              ? `No messages yet. Start the conversation in #${activeChannel.name}.`
              : 'This workspace does not have any accessible rooms yet.',
          onSend: sendMessage,
          onToggleReaction: () => {},
          onAddReaction: () => {},
          onOpenChannelDetails: () => setChannelDetailsOpen(true),
        }}
      />

      {channelDetailsOpen && activeChannel && activeDetails && (
        <ChannelDetailsModal
          channel={activeChannel}
          details={activeDetails}
          members={members}
          onClose={() => setChannelDetailsOpen(false)}
          onRenameChannel={renameChannel}
          onUpdateDetails={updateChannelDetails}
        />
      )}
    </>
  )
}
