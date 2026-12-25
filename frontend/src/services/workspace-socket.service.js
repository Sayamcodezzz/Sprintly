const configuredWsUrl = import.meta.env?.VITE_WS_URL
const apiUrl = import.meta.env?.VITE_API_URL
const WS_URL = configuredWsUrl || (apiUrl && /^https?:\/\//i.test(apiUrl)
  ? apiUrl.replace(/^http/i, 'ws').replace(/\/$/, '')
  : typeof location !== 'undefined' ? location.origin.replace(/^http/i, 'ws') + '/ws' : 'ws://localhost:5000')

const sameRoom = (a, b) => Boolean(a && b && a.workspaceId === b.workspaceId && a.roomId === b.roomId)

export const createWorkspaceSocket = ({ getToken, onEvent, onStatus, url = WS_URL }) => {
  let socket = null
  let reconnectTimer = null
  let reconnectDelay = 1000
  let stopped = false
  let authenticated = false
  let activeRoom = null
  let joinedRoom = null
  let pending = null

  const status = (value) => { if (!stopped) onStatus?.(value) }
  const emit = (event, data) => {
    if (!socket || socket.readyState !== WebSocket.OPEN || !authenticated) return false
    try { socket.send(JSON.stringify({ event, data })); return true } catch { return false }
  }
  const finishSend = (error, data) => {
    if (!pending) return
    const request = pending
    pending = null
    clearTimeout(request.timer)
    if (error) request.reject(error)
    else request.resolve(data)
  }
  const retry = () => {
    if (stopped || reconnectTimer) return
    status('disconnected')
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      void connect()
    }, reconnectDelay)
    reconnectDelay = Math.min(reconnectDelay * 2, 15000)
  }
  const connect = async () => {
    if (stopped) return
    status('connecting')
    try {
      const token = await getToken()
      if (stopped) return
      if (!token) throw new Error('Authentication required.')
      const current = new WebSocket(url)
      socket = current
      const isCurrent = () => !stopped && socket === current

      current.addEventListener('open', () => {
        if (isCurrent()) current.send(JSON.stringify({ event: 'AUTH', data: { accessToken: token } }))
      })
      current.addEventListener('message', (messageEvent) => {
        if (!isCurrent()) return
        let payload
        try { payload = JSON.parse(messageEvent.data) } catch { return }
        if (payload.event === 'AUTH_SUCCESS') {
          authenticated = true
          reconnectDelay = 1000
          status(activeRoom ? 'joining' : 'connected')
          if (activeRoom) emit('JOIN_ROOM', activeRoom)
        } else if (payload.event === 'JOIN_ROOM_SUCCESS' && sameRoom(activeRoom, payload.data)) {
          joinedRoom = activeRoom
          status('connected')
        } else if (payload.event === 'MESSAGE_SENT' && pending &&
                   payload.data?.clientMessageId === pending.id &&
                   payload.data?.roomId === pending.roomId) {
          finishSend(null, payload.data)
        } else if (payload.event === 'ERROR' && pending) {
          finishSend(new Error(payload.data?.message || 'Message was rejected.'))
        }
        onEvent?.(payload)
      })
      current.addEventListener('close', () => {
        if (!isCurrent()) return
        authenticated = false
        joinedRoom = null
        finishSend(new Error('Connection closed before message confirmation. Retry the same draft.'))
        retry()
      })
      current.addEventListener('error', () => { if (isCurrent()) status('disconnected') })
    } catch {
      retry()
    }
  }

  void connect()

  return {
    setActiveRoom: (room) => {
      if (sameRoom(activeRoom, room)) return
      if (activeRoom && authenticated) emit('LEAVE_ROOM', activeRoom)
      activeRoom = room
      joinedRoom = null
      if (activeRoom && authenticated) {
        status('joining')
        emit('JOIN_ROOM', activeRoom)
      }
    },
    sendMessage: (data) => new Promise((resolve, reject) => {
      if (pending || !sameRoom(joinedRoom, data) || !sameRoom(activeRoom, data)) {
        reject(new Error('Wait until the room is connected before sending.'))
        return
      }
      pending = {
        id: data.clientMessageId,
        roomId: data.roomId,
        resolve,
        reject,
        timer: setTimeout(() => finishSend(new Error('Message confirmation timed out. Retry the same draft.')), 10000),
      }
      if (!emit('SEND_MESSAGE', data)) finishSend(new Error('Unable to send message.'))
    }),
    isConnected: () => Boolean(authenticated && sameRoom(activeRoom, joinedRoom) && socket?.readyState === WebSocket.OPEN),
    close: () => {
      stopped = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      finishSend(new Error('Workspace closed.'))
      if (socket && socket.readyState < WebSocket.CLOSING) socket.close(1000, 'Workspace closed')
    },
  }
}
