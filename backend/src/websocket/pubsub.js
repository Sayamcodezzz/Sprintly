
import {
    redisPublisher,
    redisSubscriber
} from "../config/redis.js";

import { broadcastToRoom } from "./room.manager.js";

// ==========================================
// SUBSCRIPTION MANAGEMENT
// ==========================================

// Track local clients using each Redis channel.
const subscriptions = new Map();

// Serialize subscription operations for each channel.
const channelOperations = new Map();

// ==========================================
// MESSAGE DEDUPLICATION
// ==========================================

// Store recently processed message IDs.
const processedMessages = new Map();

const MAX_PROCESSED_MESSAGES = 100000;

const hasAlreadyProcessed = (messageId) => {
    if (processedMessages.has(messageId)) {
        return true;
    }

    processedMessages.set(messageId, Date.now());

    // Remove oldest entry when cache exceeds limit.
    if (processedMessages.size > MAX_PROCESSED_MESSAGES) {
        const oldestMessageId =
            processedMessages.keys().next().value;

        processedMessages.delete(oldestMessageId);
    }

    return false;
};

// ==========================================
// CHANNEL HELPERS
// ==========================================

const getChannel = (workspaceId, roomId) => {
    return `workspace:${workspaceId}:room:${roomId}`;
};

const runChannelOperation = async (channel, operation) => {
    const previous =
        channelOperations.get(channel) ?? Promise.resolve();

    const current = previous
        .catch(() => {})
        .then(operation);

    channelOperations.set(channel, current);

    try {
        await current;
    } finally {
        if (channelOperations.get(channel) === current) {
            channelOperations.delete(channel);
        }
    }
};

// ==========================================
// SUBSCRIBE TO ROOM
// ==========================================

export const subscribeToRoom = async (workspaceId, roomId) => {
    const channel = getChannel(workspaceId, roomId);

    await runChannelOperation(channel, async () => {
        const count = subscriptions.get(channel) || 0;

        // Already subscribed by this server.
        if (count > 0) {
            subscriptions.set(channel, count + 1);
            return;
        }

        try {
            await redisSubscriber.subscribe(channel);

            subscriptions.set(channel, 1);

            console.log(`Subscribed to ${channel}`);

        } catch (error) {
            console.error(
                "Redis subscribe error:",
                error.message
            );

            throw error;
        }
    });
};

// ==========================================
// UNSUBSCRIBE FROM ROOM
// ==========================================

export const unsubscribeFromRoom = async (workspaceId, roomId) => {
    const channel = getChannel(workspaceId, roomId);

    await runChannelOperation(channel, async () => {
        const count = subscriptions.get(channel);

        if (!count) return;

        // Other local clients still use this channel.
        if (count > 1) {
            subscriptions.set(channel, count - 1);
            return;
        }

        await redisSubscriber.unsubscribe(channel);

        subscriptions.delete(channel);

        console.log(`Unsubscribed from ${channel}`);
    });
};

// ==========================================
// PUBLISH MESSAGE
// ==========================================

export const publishToRoom = async (workspaceId, roomId, message) => {
    const channel = getChannel(workspaceId, roomId);

    await redisPublisher.publish(
        channel,
        JSON.stringify(message)
    );
};

// ==========================================
// RECEIVE MESSAGES FROM REDIS
// ==========================================

redisSubscriber.on("message", (channel, rawMessage) => {
    try {
        const message = JSON.parse(rawMessage);

        // Deduplicate message events.
        const messageId = message?.data?.id;

        if (messageId && hasAlreadyProcessed(messageId)) {
            console.log(
                `Duplicate message ignored: ${messageId}`
            );

            return;
        }

        const prefix = "workspace:";

        if (!channel.startsWith(prefix)) return;

        const [workspaceId, roomId] = channel
            .slice(prefix.length)
            .split(":room:");

        if (!workspaceId || !roomId) return;

        // Deliver only to clients connected to this server
        // and subscribed to this particular room.
        broadcastToRoom(workspaceId, roomId, message);

    } catch (error) {
        console.error(
            "Redis message processing error:",
            error.message
        );
    }
});
