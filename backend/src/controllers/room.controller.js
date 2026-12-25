import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";
import { WELCOME_ROOM_KIND } from "../services/welcome.service.js";

const requireWorkspaceMember = async (userId, workspaceId) => {
  const member = await Prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
    select: { id: true, role: true },
  });
  if (!member) throw new AppError("You are not a member of this workspace.", 403);
  return member;
};

const listRooms = async (req, res) => {
  const { workspaceId } = req.params;
  const member = await requireWorkspaceMember(req.user.id, workspaceId);

  const rooms = await Prisma.room.findMany({
    where: {
      workspaceId,
      OR: [
        { type: "PUBLIC" },
        { createdByMemberId: member.id },
        { members: { some: { workspaceMemberId: member.id } } },
      ],
    },
    select: {
      id: true,
      name: true,
      description: true,
      type: true,
      systemKind: true,
      createdAt: true,
      createdBy: { select: { user: { select: { name: true } } } },
      _count: { select: { members: true } },
    },
    orderBy: [{ systemKind: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }, { name: "asc" }],
  });

  const publicCount = rooms.some((room) => room.type === "PUBLIC")
    ? await Prisma.workspaceMember.count({ where: { workspaceId } }) : 0;
  return res.status(200).json({
    success: true,
    message: "Workspace rooms fetched successfully.",
    data: rooms.map((room) => room.type === "PUBLIC" ? { ...room, _count: { members: publicCount } } : room),
  });
};

const createRoom = async (req, res) => {
  const { workspaceId } = req.params;
  const { name, description = "", type = "PUBLIC", memberIds = [] } = req.body ?? {};
  const member = await requireWorkspaceMember(req.user.id, workspaceId);

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 40) {
    throw new AppError("Room name must be between 2 and 40 characters.", 400);
  }
  if (typeof description !== "string" || description.length > 250) {
    throw new AppError("Room description must be 250 characters or fewer.", 400);
  }
  if (!["PUBLIC", "PRIVATE"].includes(type)) {
    throw new AppError("Room type must be PUBLIC or PRIVATE.", 400);
  }

  const normalizedName = name.trim().toLowerCase().replace(/^#/, "");
  if (normalizedName === "welcome") throw new AppError("Welcome is reserved for the system channel.", 400);
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(normalizedName)) {
    throw new AppError("Use 2-40 lowercase letters, numbers or hyphens for the room name.", 400);
  }
  if (!Array.isArray(memberIds) || memberIds.some((id) => typeof id !== "string" || !id.trim())) {
    throw new AppError("Invalid workspace member IDs.", 400);
  }
  const invitedIds = type === "PRIVATE" ? [...new Set(memberIds.map((id) => id.trim()))].filter((id) => id !== member.id) : [];
  const existing = await Prisma.room.findFirst({
    where: { workspaceId, name: normalizedName },
    select: { id: true },
  });
  if (existing) throw new AppError("A room with this name already exists.", 409);

  const room = await Prisma.$transaction(async (tx) => {
    const invited = await tx.workspaceMember.findMany({
      where: { workspaceId, id: { in: invitedIds } },
      select: { id: true },
    });
    if (invited.length !== invitedIds.length) {
      throw new AppError("One or more selected members do not belong to this workspace.", 400);
    }
    const created = await tx.room.create({
      data: {
        workspaceId,
        createdByMemberId: member.id,
        name: normalizedName,
        description: description.trim() || null,
        type,
      },
      select: {
        id: true,
        name: true,
        description: true,
        type: true,
        systemKind: true,
        createdAt: true,
        createdBy: { select: { user: { select: { name: true } } } },
        _count: { select: { members: true } },
      },
    });
    await tx.roomMember.createMany({
      data: [member.id, ...invitedIds].map((workspaceMemberId) => ({
        roomId: created.id, workspaceMemberId,
      })),
    });
    const memberCount = type === "PUBLIC" ? await tx.workspaceMember.count({ where: { workspaceId } }) : 1 + invitedIds.length;
    return { ...created, _count: { members: memberCount } };
  });

  return res.status(201).json({
    success: true,
    message: "Room created successfully.",
    data: room,
  });
};

const renameRoom = async (req, res) => {
  const { workspaceId, roomId } = req.params;
  const { name } = req.body ?? {};
  const member = await requireWorkspaceMember(req.user.id, workspaceId);

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 40) {
    throw new AppError("Room name must be between 2 and 40 characters.", 400);
  }

  const room = await Prisma.room.findFirst({
    where: { id: roomId, workspaceId },
    select: { id: true, createdByMemberId: true, type: true, systemKind: true },
  });
  if (!room) throw new AppError("Room not found.", 404);
  if (room.systemKind === WELCOME_ROOM_KIND) throw new AppError("The Welcome channel cannot be renamed.", 403);
  if (room.createdByMemberId !== member.id && (room.type !== "PUBLIC" || member.role !== "OWNER")) {
    throw new AppError("Only the room creator or workspace owner can rename this room.", 403);
  }

  const normalizedName = name.trim().toLowerCase().replace(/^#/, "");
  if (normalizedName === "welcome") throw new AppError("Welcome is reserved for the system channel.", 400);
  const duplicate = await Prisma.room.findFirst({
    where: { workspaceId, name: normalizedName, NOT: { id: roomId } },
    select: { id: true },
  });
  if (duplicate) throw new AppError("A room with this name already exists.", 409);

  const updated = await Prisma.room.update({
    where: { id: roomId },
    data: { name: normalizedName },
    select: {
      id: true,
      name: true,
      description: true,
      type: true,
      systemKind: true,
      createdAt: true,
      createdBy: { select: { user: { select: { name: true } } } },
      _count: { select: { members: true } },
    },
  });

  return res.status(200).json({
    success: true,
    message: "Room renamed successfully.",
    data: updated.type === "PUBLIC"
      ? { ...updated, _count: { members: await Prisma.workspaceMember.count({ where: { workspaceId } }) } }
      : updated,
  });
};

const listRoomMembers = async (req, res) => {
  const { workspaceId, roomId } = req.params;
  const member = await requireWorkspaceMember(req.user.id, workspaceId);
  const room = await Prisma.room.findFirst({
    where: { id: roomId, workspaceId },
    select: { id: true, type: true, createdByMemberId: true },
  });
  if (!room) throw new AppError("Room not found.", 404);
  if (room.type !== "PUBLIC" && room.createdByMemberId !== member.id) {
    const invited = await Prisma.roomMember.findUnique({
      where: { roomId_workspaceMemberId: { roomId, workspaceMemberId: member.id } },
      select: { id: true },
    });
    if (!invited) throw new AppError("You do not have access to this room.", 403);
  }
  const members = await Prisma.workspaceMember.findMany({
    where: {
      workspaceId,
      ...(room.type === "PUBLIC" ? {} : {
        OR: [
          { id: room.createdByMemberId },
          { roomMemberships: { some: { roomId } } },
        ],
      }),
    },
    select: { id: true, role: true, user: { select: { id: true, name: true, email: true, avatar: true } } },
    orderBy: { joinedAt: "asc" },
  });
  return res.status(200).json({ success: true, data: members });
};

export default { listRooms, createRoom, renameRoom, listRoomMembers };
