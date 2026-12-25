// Only trusted server-side membership creation may generate these announcements.
export const WELCOME_ROOM_KIND = "WELCOME";

export const ensureWelcomeRoom = (tx, workspaceId, createdByMemberId) =>
    tx.room.upsert({
        where: { workspaceId_systemKind: { workspaceId, systemKind: WELCOME_ROOM_KIND } },
        create: {
            workspaceId,
            createdByMemberId,
            name: "Welcome",
            description: "Automatic announcements when new members join.",
            type: "PUBLIC",
            systemKind: WELCOME_ROOM_KIND,
        },
        update: {},
    });

export const recordWelcomeMessage = async (tx, { workspaceId, memberId, memberName }) => {
    const room = await ensureWelcomeRoom(tx, workspaceId, memberId);
    const message = await tx.message.create({
        data: {
            roomId: room.id,
            content: `Welcome, ${memberName}! They've joined the workspace.`,
            isSystem: true,
        },
        select: {
            id: true, roomId: true, senderId: true, content: true, isSystem: true, createdAt: true,
        },
    });

    // The workspace membership, welcome message and outbox event commit atomically.
    await tx.outboxEvent.create({
        data: {
            eventType: "NEW_MESSAGE",
            aggregateId: message.id,
            payload: {
                workspaceId,
                roomId: room.id,
                message: { ...message, createdAt: message.createdAt.toISOString() },
            },
        },
    });
    return message;
};
