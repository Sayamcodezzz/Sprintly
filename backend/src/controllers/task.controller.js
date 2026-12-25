import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";

// POST /api/projects/:projectId/tasks
const createTask = async (req, res) => {
    const { projectId } = req.params;

    const {
        title,
        description,
        assignedToMemberId,
        priority,
        status = "TODO",
        dueDate,
    } = req.body;

    // 1. Validate title
    if (typeof title !== "string" || !title.trim()) {
        throw new AppError("Task title is required.", 400);
    }

    if (title.trim().length > 150) {
        throw new AppError(
            "Task title cannot exceed 150 characters.",
            400
        );
    }

    // 2. Validate description
    if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
    ) {
        throw new AppError("Invalid task description.", 400);
    }

    // 3. Validate priority
    const allowedPriorities = ["LOW", "MEDIUM", "HIGH"];
    const taskPriority = priority || "MEDIUM";

    if (!allowedPriorities.includes(taskPriority)) {
        throw new AppError("Invalid task priority.", 400);
    }

    // 4. Validate due date
    let parsedDueDate = null;

    if (dueDate !== undefined && dueDate !== null) {
        parsedDueDate = new Date(dueDate);

        if (Number.isNaN(parsedDueDate.getTime())) {
            throw new AppError("Invalid task due date.", 400);
        }
    }

    // 5. Fetch project
    const project = await Prisma.project.findUnique({
        where: {
            id: projectId,
        },
        select: {
            id: true,
            workspaceId: true,
            status: true,
            visibility: true,
        },
    });

    if (!project) {
        throw new AppError("Project not found.", 404);
    }

    // 6. Verify workspace membership
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId: project.workspaceId,
            },
        },
        select: {
            id: true,
            role: true,
        },
    });

    if (!currentMembership) {
        throw new AppError(
            "You are not a member of this workspace.",
            403
        );
    }

    // 7. Only ACTIVE projects accept new tasks
    if (project.status !== "ACTIVE") {
        throw new AppError(
            "Tasks cannot be created in an inactive or completed project.",
            403
        );
    }

    // 8. Find current user's project membership
    const projectMembership = await Prisma.projectMember.findUnique({
        where: {
            projectId_workspaceMemberId: {
                projectId,
                workspaceMemberId: currentMembership.id,
            },
        },
        select: {
            role: true,
        },
    });

    const isWorkspaceOwner = currentMembership.role === "OWNER";

    if (!isWorkspaceOwner && !projectMembership) {
        throw new AppError(
            "You do not have access to this project.",
            403
        );
    }

    // 9. Determine who can assign tasks to others
    const isProjectAdmin = projectMembership?.role === "ADMIN";

    const canAssignToOthers =
        isWorkspaceOwner || isProjectAdmin;

    const assigneeId =
        assignedToMemberId || currentMembership.id;

    if (
        !canAssignToOthers &&
        assigneeId !== currentMembership.id
    ) {
        throw new AppError(
            "Only workspace owners and project admins can assign tasks to other members.",
            403
        );
    }

    // 10. Verify assignee belongs to the same workspace
    const assignee = await Prisma.workspaceMember.findFirst({
        where: {
            id: assigneeId,
            workspaceId: project.workspaceId,
        },
        select: {
            id: true,
        },
    });

    if (!assignee) {
        throw new AppError(
            "Assigned user is not a member of this workspace.",
            400
        );
    }

    // 11. PRIVATE projects only allow project members as assignees
    if (project.visibility === "PRIVATE") {
        const assigneeProjectMembership =
            await Prisma.projectMember.findUnique({
                where: {
                    projectId_workspaceMemberId: {
                        projectId,
                        workspaceMemberId: assigneeId,
                    },
                },
                select: {
                    id: true,
                },
            });

        if (!assigneeProjectMembership) {
            throw new AppError(
                "Private project tasks can only be assigned to project members.",
                400
            );
        }
    }

    // 12. Create task
    const task = await Prisma.task.create({
        data: {
            projectId,

            title: title.trim(),
            description: description?.trim() || null,

            status,
            priority: taskPriority,

            createdByMemberId: currentMembership.id,
            assignedToMemberId: assigneeId,

            dueDate: parsedDueDate,
        },
    });

    return res.status(201).json({
        success: true,
        message: "Task created successfully.",
        data: task,
    });
};

export default { createTask };
