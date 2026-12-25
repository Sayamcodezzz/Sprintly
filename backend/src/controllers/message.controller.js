import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

const getRoomMessages = async (req, res) => {
    const { workspaceId, roomId } = req.params;
    const rawLimit = req.query.limit ?? "30";
    const cursor = req.query.cursor;

    if (typeof rawLimit !== "string" || !/^\d+$/.test(rawLimit)) {
        throw new AppError("Limit must be an integer between 1 and 100", 400);
    }

    const limit = Number(rawLimit);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
        throw new AppError("Limit must be between 1 and 100", 400);
    }

    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId,
            },
        },
        select: { id: true },
    });

    if (!currentMembership) {
        throw new AppError("You are not a member of this workspace", 403);
    }

    const room = await Prisma.room.findFirst({
        where: { id: roomId, workspaceId },
        select: { id: true, type: true, createdByMemberId: true },
    });

    if (!room) {
        throw new AppError("Room not found", 404);
    }

    // Match WebSocket authorization: a private-room creator is also a member.
    if (room.type !== "PUBLIC") {
        const isCreator = room.createdByMemberId === currentMembership.id;

        if (!isCreator) {
            const roomMembership = await Prisma.roomMember.findUnique({
                where: {
                    roomId_workspaceMemberId: {
                        roomId,
                        workspaceMemberId: currentMembership.id,
                    },
                },
                select: { id: true },
            });

            if (!roomMembership) {
                throw new AppError("You do not have access to this room.", 403);
            }
        }
    }

    if (cursor !== undefined && typeof cursor !== "string") {
        throw new AppError("Invalid message cursor", 400);
    }

    let cursorMessage = null;
    if (cursor) {
        cursorMessage = await Prisma.message.findFirst({
            where: { id: cursor, roomId },
            select: { id: true, createdAt: true },
        });

        if (!cursorMessage) {
            throw new AppError("Invalid message cursor", 400);
        }
    }

    const messages = await Prisma.message.findMany({
        where: {
            roomId,
            ...(cursorMessage && {
                OR: [
                    { createdAt: { lt: cursorMessage.createdAt } },
                    {
                        createdAt: cursorMessage.createdAt,
                        id: { lt: cursorMessage.id },
                    },
                ],
            }),
        },
        take: limit + 1,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
            id: true,
            content: true,
            isSystem: true,
            createdAt: true,
            editedAt: true,
            deletedAt: true,
            sender: {
                select: {
                    id: true,
                    user: {
                        select: { id: true, name: true, avatar: true },
                    },
                },
            },
        },
    });

    const hasMore = messages.length > limit;
    const paginatedMessages = messages.slice(0, limit);
    paginatedMessages.reverse();

    return res.status(200).json({
        success: true,
        message: "Messages fetched successfully.",
        data: {
            messages: paginatedMessages,
            pagination: {
                limit,
                hasMore,
                nextCursor: hasMore ? paginatedMessages[0].id : null,
            },
        },
    });
};

export default { getRoomMessages };
