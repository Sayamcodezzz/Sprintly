
import Prisma from "../config/db.js";
import crypto from "node:crypto";
import AppError from "../utils/AppError.js";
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

        // 3. Create default general channel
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

        return { workspace, owner, generalRoom };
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

export default {
    createWorkspace,
    getListOfAllWorkSpace,
    getWorkspaceMembers,
    getWorkspaceById,
    getWorkSpaceProjects,
    getWorkSpaceOverview,
};
