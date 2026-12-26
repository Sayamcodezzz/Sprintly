
import Prisma from "../config/db.js";
import crypto from "node:crypto";
import AppError from "../utils/AppError.js";
import { ensureWelcomeRoom, recordWelcomeMessage } from "../services/welcome.service.js";
import {
    requireWorkspaceMember,
    visibleProjectsWhere,
} from "../services/access.service.js";

const createWorkspace = async (req, res) => {
    const { name } = req.body;

    if (typeof name !== "string" || !name.trim()) {
        throw new AppError("Workspace name is required.", 400);
    }

    const workspaceName = name.trim();

    if (workspaceName.length < 2 || workspaceName.length > 50) {
        throw new AppError(
            "Workspace name must be between 2 and 50 characters.",
            400
        );
    }

    const baseSlug = workspaceName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const slug = `${baseSlug || "workspace"}-${crypto.randomUUID().slice(0, 8)}`;

    const result = await Prisma.$transaction(async (tx) => {
        // 1. Create workspace
        const workspace = await tx.workspace.create({
            data: {
                name: workspaceName,
                slug,
            },
        });

        // 2. Add creator as workspace owner
        const owner = await tx.workspaceMember.create({
            data: {
                userId: req.user.id,
                workspaceId: workspace.id,
                role: "OWNER",
            },
        });

        // 3. Create a read-only Welcome channel and the regular general channel.
        const welcomeRoom = await ensureWelcomeRoom(tx, workspace.id, owner.id);

        const generalRoom = await tx.room.create({
            data: {
                name: "general",
                type: "PUBLIC",
                workspaceId: workspace.id,
                createdByMemberId: owner.id,
            },
        });

        // 4. Add owner to general channel
        await tx.roomMember.create({
            data: {
                roomId: generalRoom.id,
                workspaceMemberId: owner.id,
            },
        });

        return { workspace, owner, generalRoom, welcomeRoom };
    });

    return res.status(201).json({
        success: true,
        message: "Workspace created successfully.",
        data: result,
    });
};

const getListOfAllWorkSpace = async (req, res) => {

    const memberships = await Prisma.workspaceMember.findMany({
        where: {
            userId: req.user.id,
        },
        select: {
            role: true,
            joinedAt: true,
            user: {
                select: {
                    name: true,
                    email: true,
                }
            },
            workspace: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    createdAt: true,
                },
            },

        },
        orderBy: {
            joinedAt: "desc"
        },
    });

    const workspaces = memberships.map((membership) => ({
        id: membership.workspace.id,
        workspaceName: membership.workspace.name,
        slug: membership.workspace.slug,
        userName: membership.user.name,
        userEmail: membership.user.email,
        role: membership.role,
        joinedAt: membership.joinedAt
    }));

    return res.status(200).json({
        success: true,
        message: "Workspaces fetched successfully",
        data: workspaces,
    })

};


const getWorkspaceMembers = async (req, res) => {
    const { workspaceId } = req.params;

    // 1. Check whether the logged-in user belongs to this workspace
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId,
            },
        },
    });

    if (!currentMembership) {
        throw new AppError(
            "You are not a member of this workspace.",
            403
        );
    }

    // 2. Fetch all members of this workspace
    const members = await Prisma.workspaceMember.findMany({
        where: {
            workspaceId,
        },
        select: {
            id: true,
            role: true,
            designation: true,
            department: true,
            joinedAt: true,
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatar: true,
                },
            },
        },
        orderBy: {
            joinedAt: "asc",
        },
    });

    return res.status(200).json({
        success: true,
        message: "Workspace members fetched successfully.",
        data: members,
    });
};


const getWorkspaceById = async (req, res) => {
    const { workspaceId } = req.params;

    const membership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId,
            },
        },
        select: {
            id: true,
            role: true,
            joinedAt: true,
            workspace: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    createdAt: true,
                },
            },
        },
    });

    if (!membership) {
        throw new AppError("Workspace not found or you do not have access.", 404);
    }

    return res.status(200).json({
        success: true,
        message: "Workspace fetched successfully",
        data: {
            id: membership.workspace.id,
            name: membership.workspace.name,
            slug: membership.workspace.slug,
            createdAt: membership.workspace.createdAt,
            membership: {
                id: membership.id,
                role: membership.role,
                joinedAt: membership.joinedAt,
            },
        },
    });
};

const getWorkSpaceProjects = async (req, res) => {
    const { workspaceId } = req.params;

    const membership = await requireWorkspaceMember(req.user.id, workspaceId);

    const projects = await Prisma.project.findMany({
        where: visibleProjectsWhere(workspaceId, membership),
        select: {
            id: true,
            name: true,
            description: true,
            status: true,
            visibility: true,
            startDate: true,
            dueDate: true,
            createdBy: {
                select: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: true,
                        },
                    },
                },
            },
            _count: {
                select: {
                    members: true,
                    tasks: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    return res.status(200).json({
        success: true,
        message: "Workspace projects fetched successfully.",
        data: projects,
    });
};

const getWorkSpaceOverview = async (req, res) => {
    const { workspaceId } = req.params;

    const membership = await requireWorkspaceMember(req.user.id, workspaceId);

    const projectWhere = visibleProjectsWhere(workspaceId, membership);

    const [
        totalMembers,
        totalProjects,
        activeProjects,
        inactiveProjects,
        completedProjects,
    ] = await Promise.all([
        Prisma.workspaceMember.count({ where: { workspaceId } }),
        Prisma.project.count({ where: projectWhere }),
        Prisma.project.count({ where: { ...projectWhere, status: "ACTIVE" } }),
        Prisma.project.count({ where: { ...projectWhere, status: "INACTIVE" } }),
        Prisma.project.count({ where: { ...projectWhere, status: "COMPLETED" } }),
    ]);

    return res.status(200).json({
        success: true,
        message: "Workspace overview fetched successfully",
        data: {
            totalMembers,
            totalProjects,
            activeProjects,
            inactiveProjects,
            completedProjects,
        },
    });
};

// Workspace owners can rename their workspace without changing its stable slug.
const updateWorkspace = async (req, res) => {
    const { workspaceId } = req.params;
    const membership = await requireWorkspaceMember(req.user.id, workspaceId);
    if (membership.role !== "OWNER") throw new AppError("Only workspace owners can change settings.", 403);
    const name = req.body?.name;
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 50) {
        throw new AppError("Workspace name must be between 2 and 50 characters.", 400);
    }
    const workspace = await Prisma.workspace.update({
        where: { id: workspaceId },
        data: { name: name.trim() },
        select: { id: true, name: true, slug: true },
    });
    return res.status(200).json({ success: true, data: workspace });
};

// Single-use invitations expire after seven days; only the hash is stored.
// Optional email binding remains supported for existing integrations.
const createWorkspaceInvite = async (req, res) => {
    const { workspaceId } = req.params;
    const membership = await requireWorkspaceMember(req.user.id, workspaceId);
    if (membership.role !== "OWNER") throw new AppError("Only workspace owners can invite members.", 403);
    const suppliedEmail = req.body?.email;
    const email = suppliedEmail == null ? null : typeof suppliedEmail === "string" ? suppliedEmail.trim().toLowerCase() : "";
    if (email !== null) {
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new AppError("Enter a valid invitation email address.", 400);
        }
        const existing = await Prisma.workspaceMember.findFirst({
            where: { workspaceId, user: { email: { equals: email, mode: "insensitive" } } },
            select: { id: true },
        });
        if (existing) throw new AppError("This user already belongs to the workspace.", 409);
    }
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await Prisma.workspaceInvite.create({
        data: { workspaceId, createdById: req.user.id, email, tokenHash, role: "MEMBER", expiresAt },
    });
    return res.status(201).json({ success: true, data: { token, expiresAt } });
};

const acceptWorkspaceInvite = async (req, res) => {
    const token = req.body?.token;
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
        throw new AppError("Invalid invitation link.", 400);
    }
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const result = await Prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: { id: req.user.id },
            select: { id: true, name: true, email: true, emailVerified: true },
        });
        if (!user?.emailVerified) throw new AppError("Verify your email before accepting an invitation.", 403);
        const invite = await tx.workspaceInvite.findUnique({
            where: { tokenHash },
            select: { id: true, workspaceId: true, email: true, acceptedAt: true, revokedAt: true, expiresAt: true },
        });
        const now = new Date();
        if (!invite || invite.acceptedAt || invite.revokedAt || invite.expiresAt <= now) {
            throw new AppError("Invitation is invalid, expired or already used.", 400);
        }
        if (invite.email && invite.email.toLowerCase() !== user.email.toLowerCase()) {
            throw new AppError("Sign in with the email address the invitation was sent to.", 403);
        }
        // Conditional update protects against two concurrent acceptance requests.
        const claimed = await tx.workspaceInvite.updateMany({
            where: { id: invite.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
            data: { acceptedAt: now },
        });
        if (claimed.count !== 1) throw new AppError("Invitation is expired or already used.", 400);
        // The unique workspace membership prevents duplicate announcements even
        // when two different invitations for the same user are accepted at once.
        const inserted = await tx.workspaceMember.createMany({
            data: [{ userId: user.id, workspaceId: invite.workspaceId, role: "MEMBER" }],
            skipDuplicates: true,
        });
        if (inserted.count !== 1) throw new AppError("You already belong to this workspace.", 409);
        const membership = await tx.workspaceMember.findUniqueOrThrow({
            where: { userId_workspaceId: { userId: user.id, workspaceId: invite.workspaceId } },
            select: { id: true, role: true, joinedAt: true, workspace: { select: { id: true, name: true, slug: true } } },
        });
        await recordWelcomeMessage(tx, {
            workspaceId: invite.workspaceId, memberId: membership.id, memberName: user.name,
        });
        return {
            id: membership.workspace.id, workspaceName: membership.workspace.name,
            slug: membership.workspace.slug, userName: user.name, role: membership.role, joinedAt: membership.joinedAt,
        };
    });
    return res.status(200).json({ success: true, data: result });
};

export default {
    createWorkspace,
    getListOfAllWorkSpace,
    getWorkspaceMembers,
    getWorkspaceById,
    getWorkSpaceProjects,
    getWorkSpaceOverview,
    updateWorkspace,
    createWorkspaceInvite,
    acceptWorkspaceInvite,
};
