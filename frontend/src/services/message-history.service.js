export const MESSAGE_PAGE_SIZE = 30

export function roomHistoryPath(workspaceId, roomId, cursor = null) {
  const query = new URLSearchParams({ limit: String(MESSAGE_PAGE_SIZE) })
  if (cursor) query.set('cursor', cursor)
  return `/api/workspaces/${encodeURIComponent(workspaceId)}/rooms/${encodeURIComponent(roomId)}/messages?${query}`
}

export function compareMessages(a, b) {
  const time = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  return time || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

export function mergeMessagePages(existing, incoming) {
  const merged = new Map(existing.map((message) => [message.id, message]))
  for (const message of incoming) merged.set(message.id, message)
  return [...merged.values()].sort(compareMessages)
}

// Track the oldest *persisted history page*, not the latest WebSocket broadcast.
// Reconnect sync must never reset the older-message cursor to a newer page.
export function advanceHistoryPagination(current, page, { older = false } = {}) {
  const oldest = page.messages[0] || null
  const existing = current?.frontier
  if (current?.initialized && !older &&
      (!oldest || (existing && compareMessages(oldest, existing) > 0))) {
    return current
  }
  const nextCursor = page.pagination?.hasMore ? page.pagination.nextCursor || null : null
  return {
    ...current,
    initialized: true,
    frontier: oldest || existing || null,
    hasMore: Boolean(nextCursor),
    nextCursor,
  }
}
