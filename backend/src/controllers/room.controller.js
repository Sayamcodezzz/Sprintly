import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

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
      createdAt: true,
      _count: { select: { members: true } },
    },
    orderBy: [{ createdAt: "asc" }, { name: "asc" }],
  });

  return res.status(200).json({
    success: true,
    message: "Workspace rooms fetched successfully.",
    data: rooms,
  });
};

const createRoom = async (req, res) => {
  const { workspaceId } = req.params;
  const { name, description = "", type = "PUBLIC" } = req.body ?? {};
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
  const existing = await Prisma.room.findFirst({
    where: { workspaceId, name: normalizedName },
    select: { id: true },
  });
  if (existing) throw new AppError("A room with this name already exists.", 409);

  const room = await Prisma.$transaction(async (tx) => {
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
        createdAt: true,
        _count: { select: { members: true } },
      },
    });
    await tx.roomMember.create({
      data: { roomId: created.id, workspaceMemberId: member.id },
    });
    return created;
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
    select: { id: true, createdByMemberId: true },
  });
  if (!room) throw new AppError("Room not found.", 404);
  if (room.createdByMemberId !== member.id && member.role !== "OWNER") {
    throw new AppError("Only the room creator or workspace owner can rename this room.", 403);
  }

  const normalizedName = name.trim().toLowerCase().replace(/^#/, "");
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
      createdAt: true,
      _count: { select: { members: true } },
    },
  });

  return res.status(200).json({
    success: true,
    message: "Room renamed successfully.",
    data: updated,
  });
};

export default { listRooms, createRoom, renameRoom };
