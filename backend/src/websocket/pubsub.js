import {
    redisPublisher,
    redisSubscriber
} from "../config/redis.js";
import { broadcastToRoom } from "./room.manager.js";
import { createMessageDeduplicator } from "../utils/message-deduplicator.js";

const subscriptions = new Map();
const channelOperations = new Map();

// Per-process duplicate suppression. A shared Redis dedupe key would be wrong:
// it could prevent other app servers from broadcasting to their local sockets.
const processedMessages = createMessageDeduplicator({
    ttlMs: 5 * 60 * 1000,
    maxEntries: 100000,
});

const getChannel = (workspaceId, roomId) =>
    "workspace:" + workspaceId + ":room:" + roomId;

const runChannelOperation = async (channel, operation) => {
    const previous = channelOperations.get(channel) ?? Promise.resolve();
    const current = previous.catch(() => {}).then(operation);
    channelOperations.set(channel, current);

    try {
        await current;
    } finally {
        if (channelOperations.get(channel) === current) {
            channelOperations.delete(channel);
        }
    }
};

export const subscribeToRoom = async (workspaceId, roomId) => {
    const channel = getChannel(workspaceId, roomId);

    await runChannelOperation(channel, async () => {
        const count = subscriptions.get(channel) || 0;
        if (count > 0) {
            subscriptions.set(channel, count + 1);
            return;
        }

        try {
            await redisSubscriber.subscribe(channel);
            subscriptions.set(channel, 1);
            console.log("Subscribed to " + channel);
        } catch (error) {
            console.error("Redis subscribe error:", error.message);
            throw error;
        }
    });
};

export const unsubscribeFromRoom = async (workspaceId, roomId) => {
    const channel = getChannel(workspaceId, roomId);

    await runChannelOperation(channel, async () => {
        const count = subscriptions.get(channel);
        if (!count) return;
        if (count > 1) {
            subscriptions.set(channel, count - 1);
            return;
        }

        await redisSubscriber.unsubscribe(channel);
        subscriptions.delete(channel);
        console.log("Unsubscribed from " + channel);
    });
};

export const publishToRoom = async (workspaceId, roomId, message) => {
    const channel = getChannel(workspaceId, roomId);
    await redisPublisher.publish(channel, JSON.stringify(message));
};

redisSubscriber.on("message", (channel, rawMessage) => {
    try {
        const message = JSON.parse(rawMessage);
        const messageId = message?.data?.id;

        if (messageId && processedMessages.hasProcessed(messageId)) {
            console.log("Duplicate message ignored: " + messageId);
            return;
        }

        const prefix = "workspace:";
        if (!channel.startsWith(prefix)) return;

        const [workspaceId, roomId] = channel
            .slice(prefix.length)
            .split(":room:");

        if (!workspaceId || !roomId) return;
        broadcastToRoom(workspaceId, roomId, message);
    } catch (error) {
        console.error("Redis message processing error:", error.message);
    }
});
