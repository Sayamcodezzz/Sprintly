
import { WebSocket } from "ws";
import Prisma from "../config/db.js";

import {
    joinRoom,
    leaveRoom
} from "./room.manager.js";

import {
    subscribeToRoom,
    unsubscribeFromRoom,
    publishToRoom
} from "./pubsub.js";

// ==========================================
// HELPERS
// ==========================================

const sendEvent = (socket, event, data) => {
    if (socket.readyState !== WebSocket.OPEN) return;

    socket.send(JSON.stringify({
        event,
        data
    }));
};

const getRoomKey = (workspaceId, roomId) =>
    `${workspaceId}:${roomId}`;

// Serialize operations for an individual socket and room.
const runRoomOperation = async (socket, roomKey, operation) => {
    if (!socket.roomOperations) {
        socket.roomOperations = new Map();
    }

    const previous =
        socket.roomOperations.get(roomKey) ?? Promise.resolve();

    const current = previous
        .catch(() => {})
        .then(operation);

    socket.roomOperations.set(roomKey, current);

    try {
        await current;
    } finally {
        if (socket.roomOperations.get(roomKey) === current) {
            socket.roomOperations.delete(roomKey);
        }
    }
};

// ==========================================
// ROOM AUTHORIZATION
// ==========================================

const getAuthorizedRoomMember = async (
    userId,
    workspaceId,
    roomId
) => {
    const workspaceMember = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId,
                workspaceId
            }
        },
        select: {
            id: true
        }
    });

    if (!workspaceMember) {
        return {
            error: "You are not a member of this workspace."
        };
    }

    const room = await Prisma.room.findFirst({
        where: {
            id: roomId,
            workspaceId
        },
        select: {
            id: true,
            type: true,
            createdByMemberId: true
        }
    });

    if (!room) {
        return {
            error: "Room not found."
        };
    }

    if (room.type !== "PUBLIC") {
        const isCreator =
            room.createdByMemberId === workspaceMember.id;

        const roomMembership = await Prisma.roomMember.findUnique({
            where: {
                roomId_workspaceMemberId: {
                    roomId,
                    workspaceMemberId: workspaceMember.id
                }
            },
            select: {
                id: true
            }
        });

        if (!isCreator && !roomMembership) {
            return {
                error: "You do not have access to this room."
            };
        }
    }

    return {
        workspaceMember,
        room
    };
};

// ==========================================
// JOIN ROOM
// ==========================================

const handleJoinRoom = async (socket, data) => {
    const { workspaceId, roomId } = data ?? {};

    if (
        typeof workspaceId !== "string" ||
        typeof roomId !== "string"
    ) {
        return sendEvent(socket, "ERROR", {
            message: "workspaceId and roomId are required."
        });
    }

    const roomKey = getRoomKey(workspaceId, roomId);

    await runRoomOperation(socket, roomKey, async () => {
        if (
            socket.cleanupStarted ||
            socket.readyState !== WebSocket.OPEN
        ) {
            return;
        }

        if (socket.joinedRooms?.has(roomKey)) {
            return sendEvent(socket, "JOIN_ROOM_SUCCESS", {
                workspaceId,
                roomId,
                message: "Already joined this room."
            });
        }

        const authorization = await getAuthorizedRoomMember(
            socket.user.id,
            workspaceId,
            roomId
        );

        if (authorization.error) {
            return sendEvent(socket, "ERROR", {
                message: authorization.error
            });
        }

        // Recheck after the database operation.
        if (
            socket.cleanupStarted ||
            socket.readyState !== WebSocket.OPEN
        ) {
            return;
        }

        if (!socket.joinedRooms) {
            socket.joinedRooms = new Set();
        }

        // Subscribe to Redis before adding local membership.
        await subscribeToRoom(workspaceId, roomId);

        // A disconnect may have happened while subscribing.
        if (
            socket.cleanupStarted ||
            socket.readyState !== WebSocket.OPEN
        ) {
            await unsubscribeFromRoom(workspaceId, roomId);
            return;
        }

        try {
            joinRoom(workspaceId, roomId, socket);
            socket.joinedRooms.add(roomKey);
        } catch (error) {
            await unsubscribeFromRoom(workspaceId, roomId);
            throw error;
        }

        sendEvent(socket, "JOIN_ROOM_SUCCESS", {
            workspaceId,
            roomId,
            message: "Successfully joined room."
        });
    });
};

// ==========================================
// LEAVE ROOM
// ==========================================

const handleLeaveRoom = async (socket, data) => {
    const { workspaceId, roomId } = data ?? {};

    if (
        typeof workspaceId !== "string" ||
        typeof roomId !== "string"
    ) {
        return sendEvent(socket, "ERROR", {
            message: "workspaceId and roomId are required."
        });
    }

    const roomKey = getRoomKey(workspaceId, roomId);

    await runRoomOperation(socket, roomKey, async () => {
        if (!socket.joinedRooms?.has(roomKey)) {
            return sendEvent(socket, "ERROR", {
                message: "You have not joined this room."
            });
        }

        // Unsubscribe first. If Redis fails, retain local membership
        // so the operation can be retried.
        await unsubscribeFromRoom(workspaceId, roomId);

        leaveRoom(workspaceId, roomId, socket);
        socket.joinedRooms.delete(roomKey);

        sendEvent(socket, "LEAVE_ROOM_SUCCESS", {
            workspaceId,
            roomId,
            message: "Successfully left room."
        });
    });
};

// ==========================================
// SEND MESSAGE
// ==========================================

const handleSendMessage = async (socket, data) => {
    const { workspaceId, roomId, content } = data ?? {};

    if (
        typeof workspaceId !== "string" ||
        typeof roomId !== "string" ||
        typeof content !== "string"
    ) {
        return sendEvent(socket, "ERROR", {
            message: "workspaceId, roomId and content are required."
        });
    }

    const messageContent = content.trim();

    if (
        messageContent.length === 0 ||
        messageContent.length > 5000
    ) {
        return sendEvent(socket, "ERROR", {
            message: "Message must contain 1-5000 characters."
        });
    }

    const roomKey = getRoomKey(workspaceId, roomId);

    if (!socket.joinedRooms?.has(roomKey)) {
        return sendEvent(socket, "ERROR", {
            message: "Join the room before sending messages."
        });
    }

    const authorization = await getAuthorizedRoomMember(
        socket.user.id,
        workspaceId,
        roomId
    );

    if (authorization.error) {
        return sendEvent(socket, "ERROR", {
            message: authorization.error
        });
    }

    // Do not save messages from sockets that disconnected
    // while authorization was being checked.
    if (
        socket.cleanupStarted ||
        socket.readyState !== WebSocket.OPEN ||
        !socket.joinedRooms?.has(roomKey)
    ) {
        return;
    }

    const { workspaceMember } = authorization;

    const message = await Prisma.message.create({
        data: {
            roomId,
            senderId: workspaceMember.id,
            content: messageContent
        },
        select: {
            id: true,
            roomId: true,
            senderId: true,
            content: true,
            createdAt: true,
            sender: {
                select: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: true
                        }
                    }
                }
            }
        }
    });

    // Publish to every WebSocket server subscribed to this room.
    await publishToRoom(workspaceId, roomId, {
        event: "NEW_MESSAGE",
        data: message
    });

    sendEvent(socket, "MESSAGE_SENT", {
        messageId: message.id,
        roomId,
        createdAt: message.createdAt
    });
};

// ==========================================
// SOCKET EVENT HANDLER
// ==========================================

export const handleSocketEvent = async (socket, payload) => {
    if (!socket.isAuthenticated || !socket.user) {
        return sendEvent(socket, "ERROR", {
            message: "Authentication required."
        });
    }

    if (!payload || typeof payload.event !== "string") {
        return sendEvent(socket, "ERROR", {
            message: "Invalid WebSocket event."
        });
    }

    try {
        switch (payload.event) {
            case "JOIN_ROOM":
                await handleJoinRoom(socket, payload.data);
                break;

            case "LEAVE_ROOM":
                await handleLeaveRoom(socket, payload.data);
                break;

            case "SEND_MESSAGE":
                await handleSendMessage(socket, payload.data);
                break;

            default:
                sendEvent(socket, "ERROR", {
                    message: "Unknown WebSocket event."
                });
        }
    } catch (error) {
        console.error(
            `WebSocket ${payload.event} error:`,
            error.message
        );

        sendEvent(socket, "ERROR", {
            message: `Unable to process ${payload.event}.`
        });
    }
};

// ==========================================
// DISCONNECT CLEANUP
// ==========================================

export const cleanupSocketRooms = async (socket) => {
    if (socket.cleanupStarted) return;

    socket.cleanupStarted = true;

    const roomKeys = [...(socket.joinedRooms ?? [])];

    // Wait for any in-progress room operations to finish.
    const pendingOperations = [
        ...(socket.roomOperations?.values() ?? [])
    ];

    await Promise.allSettled(pendingOperations);

    // Re-read after pending operations complete.
    const joinedRooms = [
        ...(socket.joinedRooms ?? [])
    ];

    for (const roomKey of joinedRooms) {
        const [workspaceId, roomId] = roomKey.split(":");

        if (!workspaceId || !roomId) continue;

        // Serialize cleanup with other operations on this room.
        await runRoomOperation(socket, roomKey, async () => {
            if (!socket.joinedRooms?.has(roomKey)) return;

            // Unsubscribe before removing local tracking.
            try {
                await unsubscribeFromRoom(workspaceId, roomId);
            } catch (error) {
                console.error(
                    `Redis unsubscribe failed for ${roomId}:`,
                    error.message
                );
            }

            leaveRoom(workspaceId, roomId, socket);
            socket.joinedRooms.delete(roomKey);
        });
    }

    console.log(
        `Room cleanup completed for socket ${socket.user?.id ?? "unknown"}`
    );
};
