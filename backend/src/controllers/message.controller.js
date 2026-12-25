import { App } from "octokit";
import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

const getRoomMessages = async (req, res) => {
    const { workspaceId, roomId } = req.params;

    const limit = Number(req.query.Limit ?? 30);
    const cursor = req.query.cursor;

    //   validate pagination limit

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new AppError("Limit must be between 1 and 100", 400);
    }

    // verify  workspace membership

    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId,
            },
        },
        select: {
            id: true,
        }
    })

    if (!currentMembership) {
        throw new AppError("You are not a member of this workspace", 403);
    };



    // verify room belongs to workspace

    const room = await Prisma.room.findFirst({
        where: {
            id: roomId,
            workspaceId,
        },
        select: {
            id: true,
            type: true,
        },
    })

    if (!room) {
        throw new AppError("Room not found", 404);
    };

    if(room.type!=="PUBLIC"){
        const roomMembership = await Prisma.roomMember.findUnique({
            where:{
                roomId_workspaceMemberId:{
                    roomId,
                    workspaceMemberId:currentMembership.id,
                }
            },
            select:{
                id:true,
            }
        });

        if(!roomMembership){
            throw new AppError("You do not have access to this room.",403);
        }
    }


    if(cursor!== undefined && typeof cursor !== "string"){
        throw new AppError("Invalid message cursor",400);
    }

    let cursorMessage= null;

    if(cursor){
        cursorMessage = await Prisma.message.findFirst({
             where:{
                id:cursor,
                roomId,
             },select:{
                id:true,
                createdAt:true,
             }
    });

    if(!cursorMessage){
        throw new AppError("Invalid message cursor", 400);
    };

    }


    // fetch messages 

     const messages = await Prisma.message.findMany({
        where: {
            roomId,

            ...(cursorMessage && {
                OR: [
                    {
                        createdAt: {
                            lt: cursorMessage.createdAt,
                        },
                    },
                    {
                        createdAt: cursorMessage.createdAt,
                        id: {
                            lt: cursorMessage.id,
                        },
                    },
                ],
            }),
        },

        take: limit + 1,

        orderBy: [
            {
                createdAt: "desc",
            },
            {
                id: "desc",
            },
        ],

        select: {
            id: true,
            content: true,
            createdAt: true,
            editedAt: true,
            deletedAt: true,

            sender: {
                select: {
                    id: true,
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: true,
                        },
                    },
                },
            },
        },
    });
        // 6. Determine whether more messages exist
    const hasMore = messages.length > limit;

    const paginatedMessages = messages.slice(0, limit);

    // Return messages in chronological order
    paginatedMessages.reverse();

    const nextCursor = hasMore
        ? paginatedMessages[0].id
        : null;

    return res.status(200).json({
        success: true,
        message: "Messages fetched successfully.",

        data: {
            messages: paginatedMessages,
            pagination: {
                limit,
                hasMore,
                nextCursor,
            },
        },
    });
};


export default {
    getRoomMessages,
};
