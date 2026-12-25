import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorkspaceSocket } from '../src/services/workspace-socket.service.js'

class FakeSocket extends EventTarget {
  static OPEN = 1
  static CLOSING = 2
  static instances = []
  constructor() {
    super()
    this.readyState = 0
    this.sent = []
    FakeSocket.instances.push(this)
  }
  send(data) { this.sent.push(JSON.parse(data)) }
  open() {
    this.readyState = 1
    this.dispatchEvent(new Event('open'))
  }
  receive(event, data) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ event, data }) }))
  }
  close() {
    this.readyState = 3
    this.dispatchEvent(new Event('close'))
  }
}

test('authenticate, wait for room join, match persisted acknowledgement and rejoin after reconnect', async () => {
  const original = globalThis.WebSocket
  globalThis.WebSocket = FakeSocket
  let tokenCalls = 0
  const events = []
  const client = createWorkspaceSocket({
    getToken: async () => 'token-' + ++tokenCalls,
    onEvent: (payload) => events.push(payload),
    url: 'ws://localhost:5000',
  })
  const room = { workspaceId: 'w1', roomId: 'r1' }
  const draft = { ...room, content: 'Hello', clientMessageId: 'client-1' }
  try {
    client.setActiveRoom(room)
    await Promise.resolve()
    const ws = FakeSocket.instances[0]
    ws.open()
    assert.deepEqual(ws.sent[0], { event: 'AUTH', data: { accessToken: 'token-1' } })
    ws.receive('AUTH_SUCCESS', { userId: 'u1' })
    assert.deepEqual(ws.sent[1], { event: 'JOIN_ROOM', data: room })
    assert.equal(client.isConnected(), false)
    await assert.rejects(client.sendMessage(draft), /room is connected/)
    ws.receive('JOIN_ROOM_SUCCESS', room)
    assert.equal(client.isConnected(), true)
    const sent = client.sendMessage(draft)
    assert.deepEqual(ws.sent[2], { event: 'SEND_MESSAGE', data: draft })
    const confirmation = { roomId: 'r1', clientMessageId: 'client-1', message: { id: 'm1', roomId: 'r1' } }
    ws.receive('MESSAGE_SENT', confirmation)
    assert.deepEqual(await sent, confirmation)
    const interrupted = client.sendMessage({ ...draft, clientMessageId: 'client-2' })
    ws.close()
    await assert.rejects(interrupted, /Connection closed/)
    await new Promise((resolve) => setTimeout(resolve, 1100))
    const reconnect = FakeSocket.instances[1]
    reconnect.open()
    assert.deepEqual(reconnect.sent[0], { event: 'AUTH', data: { accessToken: 'token-2' } })
    reconnect.receive('AUTH_SUCCESS', { userId: 'u1' })
    assert.deepEqual(reconnect.sent[1], { event: 'JOIN_ROOM', data: room })
    reconnect.receive('JOIN_ROOM_SUCCESS', room)
    assert.equal(client.isConnected(), true)
    assert.equal(events.filter((e) => e.event === 'JOIN_ROOM_SUCCESS').length, 2)
  } finally {
    client.close()
    globalThis.WebSocket = original
  }
})
