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

  const activeChannel = channels.find((room) => room.id === activeChannelId) || null
  const activeDetails = activeChannel
    ? channelDetails[activeChannel.name] || createEmptyChannelDetails(activeChannel.name)
    : null
  const messages = activeChannel ? messagesByChat[activeChannel.id] || [] : []

  const updateRoomMessages = useCallback((roomId, incomingMessage) => {
    const normalized = normalizeMessage(incomingMessage)
    setMessagesByChat((current) => {
      const existing = current[roomId] || []
      if (existing.some((message) => message.id === normalized.id)) return current
      return { ...current, [roomId]: [...existing, normalized] }
    })
  }, [])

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

  // Authenticate one socket for this workspace page. The socket client
  // reconnects automatically and re-joins the currently selected room.
  useEffect(() => {
    let cancelled = false
    let client = null
    const startSocket = async () => {
      try {
        // Ensure the access token exists; this also refreshes an expired session.
        await apiRequest(`/api/workspaces/${activeWorkspace.id}/rooms`, { authenticated: true })
        if (cancelled) return
        const token = getAccessToken()
        if (!token) throw new Error('Your session has expired. Please sign in again.')
        client = createWorkspaceSocket({
          token,
          onStatus: setConnectionStatus,
          onEvent: (payload) => {
            if (payload.event === 'NEW_MESSAGE' && payload.data?.roomId) {
              updateRoomMessages(payload.data.roomId, payload.data)
            } else if (payload.event === 'ERROR') {
              setError(payload.data?.message || 'A realtime operation failed.')
            }
          },
        })
        socketRef.current = client
        if (activeRoomRef.current) {
          client.setActiveRoom({ workspaceId: activeWorkspace.id, roomId: activeRoomRef.current })
        }
      } catch (err) {
        if (!cancelled) {
          setConnectionStatus('disconnected')
          setError(err.message || 'Unable to connect to realtime chat.')
        }
      }
    }
    if (activeWorkspace?.id) void startSocket()
    return () => {
      cancelled = true
      client?.close()
      if (socketRef.current === client) socketRef.current = null
      setConnectionStatus('disconnected')
    }
  }, [activeWorkspace?.id, updateRoomMessages])

  // Fetch persisted history whenever navigation selects a different room.
  useEffect(() => {
    if (!activeWorkspace?.id || !activeChannelId) return
    let cancelled = false
    const loadHistory = async () => {
      try {
        const result = await apiRequest(
          `/api/workspaces/${activeWorkspace.id}/rooms/${activeChannelId}/messages?limit=50`,
          { authenticated: true },
        )
        if (cancelled) return
        const history = (result.data?.messages || []).map(normalizeMessage)
        setMessagesByChat((current) => {
          const merged = new Map()
          for (const message of history) merged.set(message.id, message)
          for (const message of current[activeChannelId] || []) merged.set(message.id, message)
          const ordered = [...merged.values()].sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt),
          )
          return { ...current, [activeChannelId]: ordered }
        })
        setError('')
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load messages for this room.')
      }
    }
    void loadHistory()
    activeRoomRef.current = activeChannelId
    socketRef.current?.setActiveRoom({
      workspaceId: activeWorkspace.id,
      roomId: activeChannelId,
    })
    return () => { cancelled = true }
  }, [activeWorkspace?.id, activeChannelId])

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

  const sendMessage = (text) => {
    if (!activeChannel || !socketRef.current?.isConnected()) {
      setError('Realtime chat is reconnecting. Please try sending again in a moment.')
      return false
    }
    const sent = socketRef.current.sendMessage({
      workspaceId: activeWorkspace.id,
      roomId: activeChannel.id,
      content: text,
      clientMessageId: crypto.randomUUID(),
    })
    if (!sent) {
      setError('Message was not sent. Please try again.')
      return false
    }
    setError('')
    return true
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
