
import { WebSocket } from "ws";

// workspaceId:roomId -> Set of WebSocket connections
const rooms = new Map();

// Generate a unique key for each workspace room
const getRoomKey = (workspaceId, roomId) => {
    return `${workspaceId}:${roomId}`;
};

// Add a client to a room
export const joinRoom = (workspaceId, roomId, socket) => {
    const roomKey = getRoomKey(workspaceId, roomId);

    if (!rooms.has(roomKey)) {
        rooms.set(roomKey, new Set());
    }

    rooms.get(roomKey).add(socket);
};

// Remove a client from a room
export const leaveRoom = (workspaceId, roomId, socket) => {
    const roomKey = getRoomKey(workspaceId, roomId);

    const room = rooms.get(roomKey);

    if (!room) return;

    room.delete(socket);

    // Delete room when no clients remain
    if (room.size === 0) {
        rooms.delete(roomKey);
    }
};

// Broadcast message to clients in a specific room
export const broadcastToRoom = (workspaceId, roomId, message) => {
    const roomKey = getRoomKey(workspaceId, roomId);

    const room = rooms.get(roomKey);

    if (!room) return;

    for (const client of room) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(message));
        }
    }
};

// Check whether a socket belongs to a room
export const isInRoom = (workspaceId, roomId, socket) => {
    const roomKey = getRoomKey(workspaceId, roomId);

    return rooms.get(roomKey)?.has(socket) ?? false;
};
