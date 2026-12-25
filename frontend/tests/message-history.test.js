import test from 'node:test'
import assert from 'node:assert/strict'
import { MESSAGE_PAGE_SIZE, roomHistoryPath, mergeMessagePages, advanceHistoryPagination } from '../src/services/message-history.service.js'

const msg = (id, second = Number(id)) => ({
  id: String(id), createdAt: new Date(second * 1000).toISOString(), content: 'Message ' + id,
})
const page = (from, to, hasMore) => ({
  messages: Array.from({ length: to - from + 1 }, (_, i) => msg(from + i)),
  pagination: { hasMore, nextCursor: hasMore ? String(from) : null },
})

test('uses 30-message pages and encodes opaque room and cursor values', () => {
  assert.equal(MESSAGE_PAGE_SIZE, 30)
  assert.equal(roomHistoryPath('w1', 'r1'), '/api/workspaces/w1/rooms/r1/messages?limit=30')
  assert.equal(roomHistoryPath('w1', 'r1', 'id/with+space '), '/api/workspaces/w1/rooms/r1/messages?limit=30&cursor=id%2Fwith%2Bspace+')
})

test('merge older pages, reconnect pages and live events without duplicate IDs', () => {
  let messages = mergeMessagePages([], page(61, 90, true).messages)
  messages = mergeMessagePages(messages, [msg(91), msg(90)])
  messages = mergeMessagePages(messages, page(31, 60, true).messages)
  messages = mergeMessagePages(messages, page(62, 91, true).messages)
  assert.equal(messages.length, 61)
  assert.deepEqual(messages.map(m => m.id), Array.from({ length: 61 }, (_, i) => String(31 + i)))
})

test('equal timestamps use deterministic ID ordering', () => {
  assert.deepEqual(mergeMessagePages([msg('b', 1)], [msg('a', 1), msg('b', 1)]).map(m => m.id), ['a', 'b'])
})

test('older cursor advances, survives newer reconnect pages, and stops at the end', () => {
  let state = advanceHistoryPagination({}, page(61, 90, true))
  assert.equal(state.nextCursor, '61')
  state = advanceHistoryPagination(state, page(31, 60, true), { older: true })
  assert.equal(state.nextCursor, '31')
  const previous = state
  state = advanceHistoryPagination(state, page(90, 119, true))
  assert.equal(state, previous)
  state = advanceHistoryPagination(state, page(1, 30, false), { older: true })
  assert.equal(state.hasMore, false)
  assert.equal(state.nextCursor, null)
  assert.equal(state.frontier.id, '1')
  assert.equal(advanceHistoryPagination(state, page(91, 120, true)), state)
})

test('empty history is exhausted but later sync can introduce new messages', () => {
  const state = advanceHistoryPagination({}, { messages: [], pagination: { hasMore: false } })
  assert.equal(state.initialized, true)
  assert.equal(state.hasMore, false)
  const next = advanceHistoryPagination(state, page(1, 30, false))
  assert.equal(next.frontier.id, '1')
  assert.equal(next.hasMore, false)
})
