// Keep this cache local to each app server so every server can fan out
// Redis Pub/Sub events to its own connected WebSocket clients.
export const createMessageDeduplicator = ({
    ttlMs = 5 * 60 * 1000,
    maxEntries = 100000,
    now = Date.now,
} = {}) => {
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
        throw new TypeError("ttlMs must be a positive number");
    }
    if (!Number.isInteger(maxEntries) || maxEntries < 1) {
        throw new TypeError("maxEntries must be a positive integer");
    }

    const entries = new Map();

    const hasProcessed = (messageId) => {
        if (typeof messageId !== "string" || messageId.length === 0) {
            return false;
        }

        const currentTime = now();
        const previousTime = entries.get(messageId);

        if (previousTime !== undefined) {
            if (currentTime - previousTime < ttlMs) return true;
            entries.delete(messageId);
        }

        while (entries.size > 0) {
            const oldestId = entries.keys().next().value;
            if (currentTime - entries.get(oldestId) < ttlMs) break;
            entries.delete(oldestId);
        }

        entries.set(messageId, currentTime);
        while (entries.size > maxEntries) {
            entries.delete(entries.keys().next().value);
        }
        return false;
    };

    return {
        hasProcessed,
        clear: () => entries.clear(),
        get size() { return entries.size; },
    };
};
