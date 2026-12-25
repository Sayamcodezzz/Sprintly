import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import WorkspaceLayout from '../components/workspace/WorkspaceLayout'
import ChannelDetailsModal from '../components/workspace/channel-details/ChannelDetailsModal'
import CreateChannelModal from '../components/workspace/CreateChannelModal'
import { navItems } from '../data/dashboardData'
import { createEmptyChannelDetails } from '../data/workspaceData'
import { apiRequest, getAccessToken } from '../api'
import { createWorkspaceSocket } from '../services/workspace-socket.service'
import { roomHistoryPath, mergeMessagePages, advanceHistoryPagination } from '../services/message-history.service'

const initialsFor = (name = 'User') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

const normalizeMessage = (message) => {
  const sender = message.sender?.user || message.sender || {}
  const name = message.isSystem ? 'Sprintly' : sender.name || 'Workspace member'
  const createdAt = message.createdAt ? new Date(message.createdAt) : new Date()
  return {
    id: message.id,
    content: message.content,
    isSystem: Boolean(message.isSystem),
    author: {
      name,
      initials: initialsFor(name),
      color: message.isSystem ? '#8b5cf6' : '#7c8cf8',
      avatar: message.isSystem ? null : sender.avatar || null,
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
  const [historyByRoom, setHistoryByRoom] = useState({})
  const [channelDetailsOpen, setChannelDetailsOpen] = useState(false)
  const [channelDetails, setChannelDetails] = useState({})
  const [createChannelOpen, setCreateChannelOpen] = useState(false)
  const [roomMemberState, setRoomMemberState] = useState({ roomId: null, members: [], loading: false, error: '' })
  const [connectionStatus, setConnectionStatus] = useState('connecting')
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [error, setError] = useState('')
  const socketRef = useRef(null)
  const activeRoomRef = useRef(null)
  const messagesRef = useRef({})
  const retryDraftRef = useRef(null)
  const historyGeneration = useRef(0)
  const historyAnchors = useRef({})
  const historyStateRef = useRef({})

  const activeChannel = channels.find((room) => room.id === activeChannelId) || null
  const roomMembers = roomMemberState.roomId === activeChannelId ? roomMemberState.members : []
  const activeDetails = activeChannel ? {
    ...createEmptyChannelDetails(activeChannel.name),
    ...channelDetails[activeChannel.name],
    isPrivate: activeChannel.type === 'PRIVATE',
    channelId: activeChannel.id,
    createdAt: new Date(activeChannel.createdAt).toLocaleDateString(),
    createdBy: activeChannel.createdBy?.user?.name || 'Workspace member',
    description: channelDetails[activeChannel.name]?.description ?? activeChannel.description ?? '',
    memberCount: roomMemberState.roomId === activeChannelId && !roomMemberState.loading && !roomMemberState.error
      ? roomMembers.length : activeChannel._count?.members || 0,
    memberIds: roomMembers.map((member) => member.id),
    membersLoading: roomMemberState.roomId !== activeChannelId || roomMemberState.loading,
    membersError: roomMemberState.roomId === activeChannelId ? roomMemberState.error : '',
  } : null
  const messages = activeChannel ? messagesByChat[activeChannel.id] || [] : []
  const history = historyByRoom[activeChannelId] || {}

  const updateHistory = useCallback((roomId, change) => {
    const previous = historyStateRef.current[roomId] || {}
    const next = typeof change === 'function' ? change(previous) : { ...previous, ...change }
    historyStateRef.current = { ...historyStateRef.current, [roomId]: next }
    setHistoryByRoom(historyStateRef.current)
  }, [])

  const mergeMessages = useCallback((roomId, incoming) => {
    const ordered = mergeMessagePages(messagesRef.current[roomId] || [], incoming.map(normalizeMessage))
    messagesRef.current = { ...messagesRef.current, [roomId]: ordered }
    setMessagesByChat(messagesRef.current)
  }, [])

  const fetchHistoryPage = useCallback(async (roomId, cursor = null) => {
    const result = await apiRequest(roomHistoryPath(activeWorkspace.id, roomId, cursor), { authenticated: true })
    return { messages: result.data?.messages || [], pagination: result.data?.pagination || {} }
  }, [activeWorkspace.id])

  // Initial history and rejoin recovery use 30-message pages. Only move the
  // older-history frontier if synchronization reaches an equally old/older page.
  const loadHistory = useCallback(async (roomId) => {
    const generation = ++historyGeneration.current
    const hasAnchor = Object.hasOwn(historyAnchors.current, roomId)
    const anchor = historyAnchors.current[roomId]
    let newest = null
    let cursor = null
    const seenCursors = new Set()
    const isCurrent = () => generation === historyGeneration.current && activeRoomRef.current === roomId
    updateHistory(roomId, { syncing: true, loadingOlder: false, olderError: '' })
    try {
      do {
        const page = await fetchHistoryPage(roomId, cursor)
        if (!isCurrent()) return
        if (!cursor) newest = page.messages.at(-1)?.id || null
        mergeMessages(roomId, page.messages)
        updateHistory(roomId, (previous) => advanceHistoryPagination(previous, page))
        if (!hasAnchor || page.messages.some((message) => message.id === anchor)) break
        const next = page.pagination?.nextCursor
        if (!next || seenCursors.has(next)) break
        seenCursors.add(next)
        cursor = next
      } while (cursor)
      historyAnchors.current[roomId] = newest
    } catch (err) {
      if (isCurrent()) setError(err.message || 'Unable to load messages for this room.')
    } finally {
      if (isCurrent()) updateHistory(roomId, { syncing: false })
    }
  }, [fetchHistoryPage, mergeMessages, updateHistory])

  // Reverse pagination is independent of the recent-history/reconnect cursor.
  const loadOlderMessages = useCallback(async () => {
    const roomId = activeRoomRef.current
    const state = historyStateRef.current[roomId]
    if (!roomId || !state?.hasMore || !state.nextCursor || state.syncing || state.loadingOlder) return
    const generation = historyGeneration.current
    const cursor = state.nextCursor
    const isCurrent = () => generation === historyGeneration.current && activeRoomRef.current === roomId
    updateHistory(roomId, { loadingOlder: true, olderError: '' })
    try {
      const page = await fetchHistoryPage(roomId, cursor)
      if (!isCurrent()) return
      mergeMessages(roomId, page.messages)
      updateHistory(roomId, (previous) => {
        const next = advanceHistoryPagination(previous, page, { older: true })
        // Prevent a malformed/stale server cursor from causing a request loop.
        return next.nextCursor === cursor ? { ...next, hasMore: false, nextCursor: null } : next
      })
    } catch (err) {
      if (isCurrent()) updateHistory(roomId, { olderError: err.message || 'Unable to load older messages.' })
    } finally {
      if (isCurrent()) updateHistory(roomId, { loadingOlder: false })
    }
  }, [fetchHistoryPage, mergeMessages, updateHistory])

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
          icon: room.systemKind === 'WELCOME' ? 'lock' : room.type === 'PRIVATE' ? 'lock' : 'hash',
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

  // Populate the details panel with real authorized members, never mock data.
  useEffect(() => {
    if (!channelDetailsOpen || !activeChannelId) return
    let current = true
    setRoomMemberState({ roomId: activeChannelId, members: [], loading: true, error: '' })
    apiRequest(`/api/workspaces/${activeWorkspace.id}/rooms/${activeChannelId}/members`, { authenticated: true })
      .then((result) => {
        if (current) setRoomMemberState({
          roomId: activeChannelId, loading: false, error: '',
          members: (result.data || []).map((member) => ({
            id: member.id,
            name: member.user?.name || member.user?.email || 'Workspace member',
            email: member.user?.email || '',
            initials: initialsFor(member.user?.name || member.user?.email || 'Member'),
            color: '#7c8cf8',
          })),
        })
      })
      .catch((err) => {
        if (current) setRoomMemberState({ roomId: activeChannelId, members: [], loading: false, error: err.message || 'Unable to load channel members.' })
      })
    return () => { current = false }
  }, [activeWorkspace.id, activeChannelId, channelDetailsOpen])

  const addChannel = async (payload) => {
    const result = await apiRequest(`/api/workspaces/${activeWorkspace.id}/rooms`, {
      method: 'POST',
      authenticated: true,
      body: payload,
    })
    const room = { ...result.data, icon: result.data.type === 'PRIVATE' ? 'lock' : 'hash' }
    setChannels((current) => [...current, room])
    selectChannel(room.id)
    setChannelsOpen(false)
  }

  const sendMessage = async (text) => {
    if (activeChannel?.systemKind === 'WELCOME') return false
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
    if (!activeChannel || !activeWorkspace?.id || activeChannel.systemKind === 'WELCOME') return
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
    isPrivate: activeChannel?.type === 'PRIVATE',
    readOnly: activeChannel?.systemKind === 'WELCOME',
    name: activeChannel?.name || (loadingRooms ? 'Loading rooms…' : 'No room selected'),
    description: error || (activeChannel?.systemKind === 'WELCOME' ? 'Automatic member welcome announcements' : connectionStatus === 'connected' ? 'Realtime connection active' : `Realtime ${connectionStatus}`),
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
          onAddChannel: () => setCreateChannelOpen(true),
          onAddDm: () => {},
          onSeeAllDms: () => {},
        }}
        chatProps={{
          header,
          roomId: activeChannelId,
          readOnly: activeChannel?.systemKind === 'WELCOME',
          messages,
          hasOlder: Boolean(history.hasMore),
          historyLoading: Boolean(history.syncing),
          loadingOlder: Boolean(history.loadingOlder),
          olderError: history.olderError || '',
          onLoadOlder: loadOlderMessages,
          emptyLabel: loadingRooms
            ? 'Loading workspace rooms…'
            : history.syncing
              ? 'Loading messages…'
              : activeChannel
                ? activeChannel.systemKind === 'WELCOME'
                  ? 'Welcome announcements will appear here when new members join.'
                  : `No messages yet. Start the conversation in #${activeChannel.name}.`
                : 'This workspace does not have any accessible rooms yet.',
          onSend: sendMessage,
          onToggleReaction: () => {},
          onAddReaction: () => {},
          onOpenChannelDetails: () => setChannelDetailsOpen(true),
        }}
      />

      {createChannelOpen && <CreateChannelModal workspaceId={activeWorkspace.id} onClose={() => setCreateChannelOpen(false)} onCreate={addChannel} />}

      {channelDetailsOpen && activeChannel && activeDetails && (
        <ChannelDetailsModal
          channel={activeChannel}
          details={activeDetails}
          members={roomMembers}
          onClose={() => setChannelDetailsOpen(false)}
          onRenameChannel={renameChannel}
          onUpdateDetails={updateChannelDetails}
        />
      )}
    </>
  )
}
