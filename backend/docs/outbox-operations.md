# Transactional outbox operations

Sprintly writes the chat message and its OutboxEvent in the same PostgreSQL
transaction. The worker publishes committed events to Redis Pub/Sub and then
marks them as PUBLISHED.

Delivery is **at least once**, not exactly once. If Redis accepts a publish but
the worker cannot persist the PUBLISHED status, the event can be published
again after recovery. WebSocket clients should ignore message IDs they have
already applied. The server also keeps a bounded, expiring per-process
duplicate-delivery cache. Do not share that cache across application servers:
each server must broadcast to its own connected sockets.

## Inspect outbox health

```sql
SELECT status, COUNT(*) AS event_count
FROM "OutboxEvent"
GROUP BY status
ORDER BY status;
```

Inspect recent failures:

```sql
SELECT id, "eventType", attempts, "lastError", "createdAt", "updatedAt"
FROM "OutboxEvent"
WHERE status = 'FAILED'
ORDER BY "updatedAt" DESC
LIMIT 100;
```

Inspect stale processing locks:

```sql
SELECT id, "eventType", attempts, "lockedAt", "lockedBy"
FROM "OutboxEvent"
WHERE status = 'PROCESSING'
  AND ("lockedAt" IS NULL OR "lockedAt" < NOW() - INTERVAL '2 minutes')
ORDER BY "createdAt";
```

## Retry one reviewed failed event

Inspect the event and confirm its payload is valid before retrying. Reset only
that event by its exact ID:

```sql
UPDATE "OutboxEvent"
SET
    status = 'PENDING',
    attempts = 0,
    "availableAt" = NOW(),
    "lockedAt" = NULL,
    "lockedBy" = NULL,
    "lastError" = NULL,
    "updatedAt" = NOW()
WHERE id = '<REVIEWED_EVENT_ID>'
  AND status = 'FAILED'
RETURNING id, status, attempts, "availableAt";
```

The update should return exactly one row. Do not blanket-reset all failed
events. Investigate the recorded error and payload first.

## Operational notes

- Transient failures use exponential backoff, capped at 60 seconds.
- An event is marked FAILED after ten claimed attempts.
- A PROCESSING row left by a crashed worker becomes eligible for recovery
  after the two-minute lock timeout.
- Monitor FAILED and stale PROCESSING counts.
- Never expose manual retry as an unauthenticated public API.
