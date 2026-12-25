import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

/**
 * Who is allowed to see/do what, in one place.
 *
 * Rules:
 *  - You must be a workspace member to touch anything in that workspace.
 *  - PUBLIC projects are visible to every workspace member.
 *  - PRIVATE projects are visible to workspace OWNERs and to project members.
 */

// Returns the caller's WorkspaceMember row ({ id, role }) or throws 403.
export const requireWorkspaceMember = async (userId, workspaceId) => {
    const membership = await Prisma.workspaceMember.findUnique({
        where: { userId_workspaceId: { userId, workspaceId } },
        select: { id: true, role: true },
    });

    if (!membership) {
        throw new AppError("You are not a member of this workspace.", 403);
    }

    return membership;
};

// Prisma `where` for "projects in this workspace that this member can see".
export const visibleProjectsWhere = (workspaceId, membership) => {
    if (membership.role === "OWNER") {
        return { workspaceId };
    }

    return {
        workspaceId,
        OR: [
            { visibility: "PUBLIC" },
            {
                visibility: "PRIVATE",
                members: { some: { workspaceMemberId: membership.id } },
            },
        ],
    };
};

// Loads a project by id and checks the caller may see it.
//
// The workspace comes from the project row, never from the request, so a
// member of workspace A can't reach projects of workspace B by guessing ids.
// "Not found" and "not allowed" give the same 404 so ids can't be probed.
export const requireProjectAccess = async (userId, projectId) => {
    const project = await Prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true, workspaceId: true, visibility: true, status: true },
    });

    if (!project) {
        throw new AppError("Project not found.", 404);
    }

    const membership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: { userId, workspaceId: project.workspaceId },
        },
        select: { id: true, role: true },
    });

    if (!membership) {
        throw new AppError("Project not found.", 404);
    }

    if (project.visibility === "PRIVATE" && membership.role !== "OWNER") {
        const projectMember = await Prisma.projectMember.findUnique({
            where: {
                projectId_workspaceMemberId: {
                    projectId: project.id,
                    workspaceMemberId: membership.id,
                },
            },
            select: { id: true },
        });

        if (!projectMember) {
            throw new AppError("Project not found.", 404);
        }
    }

    return { project, membership };
};

// True if this workspace member could be given work in `project`.
export const canBeAssignedInProject = async (project, workspaceMemberId) => {
    const member = await Prisma.workspaceMember.findFirst({
        where: { id: workspaceMemberId, workspaceId: project.workspaceId },
        select: { id: true, role: true },
    });

    if (!member) return false;
    if (project.visibility === "PUBLIC" || member.role === "OWNER") return true;

    const projectMember = await Prisma.projectMember.findUnique({
        where: {
            projectId_workspaceMemberId: {
                projectId: project.id,
                workspaceMemberId: member.id,
            },
        },
        select: { id: true },
    });

    return Boolean(projectMember);
};
