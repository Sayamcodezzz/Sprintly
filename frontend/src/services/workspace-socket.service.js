const configuredWsUrl = import.meta.env.VITE_WS_URL
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const WS_URL = configuredWsUrl || apiUrl.replace(/^http/i, 'ws').replace(/\/$/, '')

export const createWorkspaceSocket = ({ token, onEvent, onStatus }) => {
  let socket = null
  let reconnectTimer = null
  let reconnectDelay = 1000
  let stopped = false
  let authenticated = false
  let activeRoom = null

  const emit = (event, data) => {
    if (!socket || socket.readyState !== WebSocket.OPEN || !authenticated) return false
    socket.send(JSON.stringify({ event, data }))
    return true
  }

  const connect = () => {
    if (stopped) return
    onStatus?.('connecting')
    socket = new WebSocket(WS_URL)

    socket.addEventListener('open', () => {
      reconnectDelay = 1000
      socket.send(JSON.stringify({
        event: 'AUTH',
        data: { accessToken: token },
      }))
    })

    socket.addEventListener('message', (messageEvent) => {
      let payload
      try {
        payload = JSON.parse(messageEvent.data)
      } catch {
        return
      }

      if (payload.event === 'AUTH_SUCCESS') {
        authenticated = true
        onStatus?.('connected')
        if (activeRoom) emit('JOIN_ROOM', activeRoom)
      } else if (payload.event === 'JOIN_ROOM_SUCCESS') {
        onStatus?.('connected')
      } else if (payload.event === 'ERROR') {
        onEvent?.(payload)
      }

      onEvent?.(payload)
    })

    socket.addEventListener('close', () => {
      authenticated = false
      onStatus?.('disconnected')
      if (stopped) return
      reconnectTimer = setTimeout(connect, reconnectDelay)
      reconnectDelay = Math.min(reconnectDelay * 2, 15000)
    })

    socket.addEventListener('error', () => {
      onStatus?.('disconnected')
    })
  }

  connect()

  return {
    setActiveRoom: (room) => {
      if (activeRoom && authenticated) emit('LEAVE_ROOM', activeRoom)
      activeRoom = room
      if (activeRoom && authenticated) emit('JOIN_ROOM', activeRoom)
    },
    sendMessage: (data) => emit('SEND_MESSAGE', data),
    isConnected: () => Boolean(authenticated && socket?.readyState === WebSocket.OPEN),
    close: () => {
      stopped = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (socket && socket.readyState < WebSocket.CLOSING) socket.close(1000, 'Workspace closed')
    },
  }
}
