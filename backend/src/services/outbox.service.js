
import { randomUUID } from "node:crypto";

import Prisma from "../config/db.js";
import { publishToRoom } from "../websocket/pubsub.js";

const BATCH_SIZE = 10;
const MAX_ATTEMPTS = 10;
const LOCK_TIMEOUT_SECONDS = 120;

const workerId = `${process.pid}-${randomUUID()}`;

let isBatchRunning = false;

// ==========================================
// CLAIM OUTBOX EVENTS
// ==========================================

const claimOutboxEvents = async () => {
    const events = await Prisma.$queryRaw`
        WITH candidates AS (
            SELECT id
            FROM "OutboxEvent"
            WHERE
                (
                    "status" = 'PENDING'
                    AND "availableAt" <= NOW()
                )
                OR
                (
                    "status" = 'PROCESSING'
                    AND (
                        "lockedAt" IS NULL
                        OR "lockedAt" < NOW() -
                            (${LOCK_TIMEOUT_SECONDS} * INTERVAL '1 second')
                    )
                )
            ORDER BY "createdAt" ASC
            LIMIT ${BATCH_SIZE}
            FOR UPDATE SKIP LOCKED
        )

        UPDATE "OutboxEvent" AS event
        SET
            "status" = 'PROCESSING'::"OutboxStatus",
            "lockedAt" = NOW(),
            "lockedBy" = ${workerId},
            "attempts" = event."attempts" + 1,
            "updatedAt" = NOW()

        FROM candidates

        WHERE event.id = candidates.id

        RETURNING
            event.id,
            event."eventType",
            event.payload,
            event.attempts;
    `;

    return events;
};

// ==========================================
// MARK EVENT AS PUBLISHED
// ==========================================

const markEventAsPublished = async (eventId) => {
    const result = await Prisma.outboxEvent.updateMany({
        where: {
            id: eventId,
            status: "PROCESSING",
            lockedBy: workerId,
        },
        data: {
            status: "PUBLISHED",
            publishedAt: new Date(),
            lockedAt: null,
            lockedBy: null,
            lastError: null,
        },
    });

    if (result.count !== 1) {
        throw new Error(
            `Could not mark outbox event ${eventId} as published`
        );
    }
};

// ==========================================
// HANDLE FAILED PUBLICATION
// ==========================================

const handleFailedEvent = async (event, error) => {
    const isPermanentlyFailed =
        event.attempts >= MAX_ATTEMPTS;

    const retryDelay = Math.min(
        1000 * (2 ** (event.attempts - 1)),
        60000
    );

    const result = await Prisma.outboxEvent.updateMany({
        where: {
            id: event.id,
            status: "PROCESSING",
            lockedBy: workerId,
        },
        data: {
            status: isPermanentlyFailed
                ? "FAILED"
                : "PENDING",

            ...(!isPermanentlyFailed && {
                availableAt: new Date(
                    Date.now() + retryDelay
                ),
            }),

            lockedAt: null,
            lockedBy: null,

            lastError: error.message.slice(0, 2000),
        },
    });

    if (result.count !== 1) {
        console.warn(
            `Outbox event ${event.id} is no longer owned by this worker`
        );
        return;
    }

    if (isPermanentlyFailed) {
        console.error(
            `Outbox event ${event.id} permanently failed after ${event.attempts} attempts`
        );
    } else {
        console.warn(
            `Outbox event ${event.id} will retry in ${retryDelay} ms`
        );
    }
};

// ==========================================
// PROCESS ONE OUTBOX EVENT
// ==========================================

const processOutboxEvent = async (event) => {
    try {
        const payload = event.payload;

        if (
            event.eventType !== "NEW_MESSAGE" ||
            !payload?.workspaceId ||
            !payload?.roomId ||
            !payload?.message?.id
        ) {
            throw new Error(
                `Invalid outbox event payload: ${event.id}`
            );
        }

        await publishToRoom(
            payload.workspaceId,
            payload.roomId,
            {
                event: event.eventType,
                data: payload.message,
            }
        );

        await markEventAsPublished(event.id);

        console.log(
            `Outbox event published: ${event.id}`
        );

    } catch (error) {
        console.error(
            `Outbox event processing failed: ${event.id}`,
            error.message
        );

        await handleFailedEvent(event, error);
    }
};

// ==========================================
// PROCESS OUTBOX BATCH
// ==========================================

export const processOutboxBatch = async () => {
    if (isBatchRunning) return;

    isBatchRunning = true;

    try {
        const events = await claimOutboxEvents();

        if (events.length === 0) {
            return;
        }

        console.log(
            `Outbox worker claimed ${events.length} events`
        );

        for (const event of events) {
            await processOutboxEvent(event);
        }

    } catch (error) {
        console.error(
            "Outbox batch processing error:",
            error.message
        );

    } finally {
        isBatchRunning = false;
    }
};
