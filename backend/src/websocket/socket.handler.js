
import { WebSocket } from "ws";
import Prisma from "../config/db.js";
import { WELCOME_ROOM_KIND } from "../services/welcome.service.js";

import {
    joinRoom,
    leaveRoom
} from "./room.manager.js";

import {
    subscribeToRoom,
    unsubscribeFromRoom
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

const getRoomKey = (workspaceId, roomId) => {
    return `${workspaceId}:${roomId}`;
};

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
            systemKind: true,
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

        // Check whether the socket disconnected during subscription.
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
    const {
        workspaceId,
        roomId,
        content,
        clientMessageId
    } = data ?? {};

    if (
        typeof workspaceId !== "string" ||
        typeof roomId !== "string" ||
        typeof content !== "string"
    ) {
        return sendEvent(socket, "ERROR", {
            message: "workspaceId, roomId and content are required."
        });
    }

    if (
        clientMessageId !== undefined &&
        (
            typeof clientMessageId !== "string" ||
            clientMessageId.trim().length === 0 ||
            clientMessageId.trim().length > 128
        )
    ) {
        return sendEvent(socket, "ERROR", {
            message: "Invalid clientMessageId."
        });
    }

    const normalizedClientMessageId =
        clientMessageId?.trim();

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

    if (
        socket.cleanupStarted ||
        socket.readyState !== WebSocket.OPEN ||
        !socket.joinedRooms?.has(roomKey)
    ) {
        return;
    }

    if (authorization.room.systemKind === WELCOME_ROOM_KIND) {
        return sendEvent(socket, "ERROR", { message: "The Welcome channel is read-only. Only automatic announcements are allowed." });
    }

    const { workspaceMember } = authorization;

    const messageSelect = {
        id: true,
        roomId: true,
        senderId: true,
        content: true,
        isSystem: true,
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
    };

    let message;

    try {
        // Save message and outbox event atomically.
        message = await Prisma.$transaction(async (tx) => {
            const createdMessage = await tx.message.create({
                data: {
                    roomId,
                    senderId: workspaceMember.id,
                    content: messageContent,
                    clientMessageId: normalizedClientMessageId
                },
                select: messageSelect
            });

            await tx.outboxEvent.create({
                data: {
                    eventType: "NEW_MESSAGE",
                    aggregateId: createdMessage.id,
                    payload: {
                        workspaceId,
                        roomId,
                        message: {
                            ...createdMessage,
                            createdAt: createdMessage.createdAt.toISOString()
                        }
                    }
                }
            });

            return createdMessage;
        });

    } catch (error) {
        // Prevent duplicate messages on client retries.
        if (
            error.code === "P2002" &&
            normalizedClientMessageId
        ) {
            const existingMessage = await Prisma.message.findUnique({
                where: {
                    senderId_clientMessageId: {
                        senderId: workspaceMember.id,
                        clientMessageId: normalizedClientMessageId
                    }
                },
                select: messageSelect
            });

            if (existingMessage) {
                if (existingMessage.roomId !== roomId || existingMessage.content !== messageContent) {
                    return sendEvent(socket, "ERROR", {
                        message: "clientMessageId already belongs to a different message."
                    });
                }
                return sendEvent(socket, "MESSAGE_SENT", {
                    messageId: existingMessage.id,
                    roomId,
                    createdAt: existingMessage.createdAt,
                    clientMessageId: normalizedClientMessageId,
                    message: existingMessage,
                });
            }
        }

        throw error;
    }

    // Message and outbox event are committed.
    // Redis publication is handled by the outbox worker.
    sendEvent(socket, "MESSAGE_SENT", {
        messageId: message.id,
        roomId,
        createdAt: message.createdAt,
        clientMessageId: normalizedClientMessageId,
        message,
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

    // Wait for existing room operations to finish.
    const pendingOperations = [
        ...(socket.roomOperations?.values() ?? [])
    ];

    await Promise.allSettled(pendingOperations);

    // Re-read rooms after pending operations complete.
    const joinedRooms = [
        ...(socket.joinedRooms ?? [])
    ];

    for (const roomKey of joinedRooms) {
        const [workspaceId, roomId] = roomKey.split(":");

        if (!workspaceId || !roomId) continue;

        await runRoomOperation(socket, roomKey, async () => {
            if (!socket.joinedRooms?.has(roomKey)) return;

            try {
                await unsubscribeFromRoom(workspaceId, roomId);
            } catch (error) {
                console.error(
                    `Redis unsubscribe failed for ${roomId}:`,
                    error.message
                );
            }

            // Always remove the disconnected socket locally.
            leaveRoom(workspaceId, roomId, socket);
            socket.joinedRooms.delete(roomKey);
        });
    }

    console.log(
        `Room cleanup completed for socket ${socket.user?.id ?? "unknown"}`
    );
};
