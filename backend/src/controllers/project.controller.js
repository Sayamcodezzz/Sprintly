import { email, success } from "zod";
import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";
import projectSchema from "../validators/project.validator.js";


// ============================================
// CREATE PROJECT
// POST /api/workspaces/:workspaceId/projects
// ============================================

const createProject = async (req, res) => {
    const { workspaceId } = req.params;

    // 1. Validate request body using Zod
    const validationResult = projectSchema.safeParse(req.body);

    if (!validationResult.success) {
        const message = validationResult.error.issues
            .map((issue) => issue.message)
            .join(", ");

        throw new AppError(message, 400);
    }

    // 2. Extract validated and transformed data
    const {
        name,
        description,
        visibility,
        startDate,
        dueDate,
        githubRepoUrl,
        memberIds,
    } = validationResult.data;

    const projectVisibility = visibility || "PUBLIC";

    // 3. Validate date order
    if (
        startDate &&
        dueDate &&
        dueDate < startDate
    ) {
        throw new AppError(
            "Due date cannot be earlier than start date.",
            400
        );
    }

    // 4. Create project and members in one transaction
    const project = await Prisma.$transaction(async (tx) => {

        // Find logged-in user's workspace membership
        const currentMembership = await tx.workspaceMember.findUnique({
            where: {
                userId_workspaceId: {
                    userId: req.user.id,
                    workspaceId,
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

        // Remove duplicate IDs and creator ID
        const uniqueMemberIds = [
            ...new Set(memberIds),
        ].filter((id) => id !== currentMembership.id);

        // Verify selected users belong to this workspace
        const workspaceMembers = await tx.workspaceMember.findMany({
            where: {
                id: {
                    in: uniqueMemberIds,
                },
                workspaceId,
            },
            select: {
                id: true,
            },
        });

        if (workspaceMembers.length !== uniqueMemberIds.length) {
            throw new AppError(
                "One or more selected users do not belong to this workspace.",
                400
            );
        }

        // Create project
        const newProject = await tx.project.create({
            data: {
                workspaceId,
                createdByMemberId: currentMembership.id,

                name,
                description: description?.trim() || null,

                visibility: projectVisibility,
                status: "ACTIVE",

                githubRepoUrl: githubRepoUrl || null,

                startDate: startDate || null,
                dueDate: dueDate || null,
            },
        });

        // Creator automatically becomes project ADMIN
        await tx.projectMember.create({
            data: {
                projectId: newProject.id,
                workspaceMemberId: currentMembership.id,
                role: "ADMIN",
            },
        });

        // Add selected members as project MEMBER
        if (uniqueMemberIds.length > 0) {
            await tx.projectMember.createMany({
                data: uniqueMemberIds.map((memberId) => ({
                    projectId: newProject.id,
                    workspaceMemberId: memberId,
                    role: "MEMBER",
                })),
            });
        }

        return newProject;
    });

    return res.status(201).json({
        success: true,
        message: "Project created successfully.",
        data: project,
    });
};


// ============================================
// CREATE TASK
// POST /api/projects/:projectId/tasks
// ============================================

const createTask = async (req, res) => {
    const { projectId } = req.params;

    const {
        title,
        description,
        assignedToMemberId,
        priority,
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

            status: "TODO",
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


// ============================================
// GET PROJECT BY ID
// GET /api/projects/:projectId
// ============================================

const getProjectById = async (req, res) => {
    const { projectId } = req.params;

    const project = await Prisma.project.findUnique({
        where: {
            id: projectId,
        },
    });

    if (!project) {
        throw new AppError("Project not found", 404);
    }

    // Check workspace membership
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId: project.workspaceId,
            },
        },
    });

    if (!currentMembership) {
        throw new AppError(
            "You are not a member of this workspace",
            403
        );
    }

    // Check private project access
    if (currentMembership.role !== "OWNER") {
        if (project.visibility === "PRIVATE") {
            const projectMembership = await Prisma.projectMember.findUnique({
                where: {
                    projectId_workspaceMemberId: {
                        projectId,
                        workspaceMemberId: currentMembership.id,
                    },
                },
            });

            if (!projectMembership) {
                throw new AppError(
                    "You do not have access to this project",
                    403
                );
            }
        }
    }

    // Fetch complete project details
    const projectDetails = await Prisma.project.findUnique({
        where: {
            id: projectId,
        },
        include: {
            createdBy: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            },

            members: {
                include: {
                    workspaceMember: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                },
                            },
                        },
                    },
                },
            },

            _count: {
                select: {
                    tasks: true,
                    members: true,
                },
            },
        },
    });

    return res.status(200).json({
        success: true,
        message: "Project fetched successfully",
        data: projectDetails,
    });
};


// ============================================
// GET PROJECT MEMBERS
// GET /api/projects/:projectId/members
// ============================================

const getProjectMembers = async (req, res) => {
    const { projectId } = req.params;

    // Find project
    const project = await Prisma.project.findUnique({
        where: {
            id: projectId,
        },
        select: {
            id: true,
            workspaceId: true,
            visibility: true,
        },
    });

    if (!project) {
        throw new AppError("Project not found", 404);
    }

    // Check workspace membership
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId: project.workspaceId,
            },
        },
    });

    if (!currentMembership) {
        throw new AppError(
            "You are not a member of this workspace",
            403
        );
    }

    // Check private project access
    if (
        currentMembership.role !== "OWNER" &&
        project.visibility === "PRIVATE"
    ) {
        const projectMembership = await Prisma.projectMember.findUnique({
            where: {
                projectId_workspaceMemberId: {
                    projectId,
                    workspaceMemberId: currentMembership.id,
                },
            },
        });

        if (!projectMembership) {
            throw new AppError(
                "You do not have access to this project",
                403
            );
        }
    }

    // Fetch project members
    const members = await Prisma.projectMember.findMany({
        where: {
            projectId,
        },
        select: {
            id: true,
            role: true,
            joinedAt: true,

            workspaceMember: {
                select: {
                    id: true,
                    designation: true,
                    department: true,

                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            avatar: true,
                        },
                    },
                },
            },
        },
        orderBy: {
            joinedAt: "asc",
        },
    });

    return res.status(200).json({
        success: true,
        message: "Project members fetched successfully",
        data: members,
    });
};


// ============================================
// GET TASK BY ID
// GET /api/projects/:projectId/tasks/:taskId
// ============================================

const getTaskById = async (req, res) => {
    const { projectId, taskId } = req.params;

    // Find project
    const project = await Prisma.project.findUnique({
        where: {
            id: projectId,
        },
        select: {
            id: true,
            workspaceId: true,
            visibility: true,
        },
    });

    if (!project) {
        throw new AppError("Project not found", 404);
    }

    // Check workspace membership
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId: project.workspaceId,
            },
        },
    });

    if (!currentMembership) {
        throw new AppError(
            "You are not a member of this workspace",
            403
        );
    }

    // Check private project access
    if (
        currentMembership.role !== "OWNER" &&
        project.visibility === "PRIVATE"
    ) {
        const projectMembership = await Prisma.projectMember.findUnique({
            where: {
                projectId_workspaceMemberId: {
                    projectId,
                    workspaceMemberId: currentMembership.id,
                },
            },
        });

        if (!projectMembership) {
            throw new AppError(
                "You do not have access to this project",
                403
            );
        }
    }

    // Fetch task
    const task = await Prisma.task.findFirst({
        where: {
            id: taskId,
            projectId,
        },
        include: {
            createdBy: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            avatar: true,
                        },
                    },
                },
            },

            assignedTo: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            avatar: true,
                        },
                    },
                },
            },
        },
    });

    if (!task) {
        throw new AppError("Task not found", 404);
    }

    return res.status(200).json({
        success: true,
        message: "Task fetched successfully",
        data: task,
    });
};


// ============================================
// UPDATE TASK
// PATCH /api/projects/:projectId/tasks/:taskId
// ============================================

const updateTask = async (req, res) => {
    const { projectId, taskId } = req.params;

    const {
        title,
        description,
        status,
        priority,
        assignedToMemberId,
        dueDate,
    } = req.body;

    // Find project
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
        throw new AppError("Project not found", 404);
    }

    if (project.status !== "ACTIVE") {
        throw new AppError(
            "Tasks can only be modified in active projects",
            400
        );
    }

    // Find current workspace membership
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId: project.workspaceId,
            },
        },
    });

    if (!currentMembership) {
        throw new AppError("You are not a workspace member", 403);
    }

    // Check project membership
    const projectMembership = await Prisma.projectMember.findUnique({
        where: {
            projectId_workspaceMemberId: {
                projectId,
                workspaceMemberId: currentMembership.id,
            },
        },
    });

    const isOwner = currentMembership.role === "OWNER";
    const isAdmin = projectMembership?.role === "ADMIN";

    if (!isOwner && !projectMembership) {
        throw new AppError(
            "You do not have access to this project",
            403
        );
    }

    // Find task
    const task = await Prisma.task.findFirst({
        where: {
            id: taskId,
            projectId,
        },
    });

    if (!task) {
        throw new AppError("Task not found", 404);
    }

    const canManageAnyTask = isOwner || isAdmin;

    if (
        !canManageAnyTask &&
        task.assignedToMemberId !== currentMembership.id
    ) {
        throw new AppError(
            "You can only update tasks assigned to you",
            403
        );
    }

    // Validate status and priority
    const allowedStatuses = [
        "TODO",
        "IN_PROGRESS",
        "IN_REVIEW",
        "DONE",
        "HOLD",
    ];

    const allowedPriorities = ["LOW", "MEDIUM", "HIGH"];

    if (status !== undefined && !allowedStatuses.includes(status)) {
        throw new AppError("Invalid task status", 400);
    }

    if (priority !== undefined && !allowedPriorities.includes(priority)) {
        throw new AppError("Invalid task priority", 400);
    }

    if (
        title !== undefined &&
        (typeof title !== "string" || !title.trim())
    ) {
        throw new AppError("Task title cannot be empty", 400);
    }

    if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
    ) {
        throw new AppError("Invalid task description", 400);
    }

    // Validate reassignment
    if (assignedToMemberId !== undefined) {
        if (!canManageAnyTask) {
            throw new AppError(
                "Only project admins can reassign tasks",
                403
            );
        }

        const assignee = await Prisma.workspaceMember.findFirst({
            where: {
                id: assignedToMemberId,
                workspaceId: project.workspaceId,
            },
        });

        if (!assignee) {
            throw new AppError(
                "Assignee is not a workspace member",
                400
            );
        }

        if (project.visibility === "PRIVATE") {
            const projectAssignee = await Prisma.projectMember.findUnique({
                where: {
                    projectId_workspaceMemberId: {
                        projectId,
                        workspaceMemberId: assignedToMemberId,
                    },
                },
            });

            if (!projectAssignee) {
                throw new AppError(
                    "Assignee must belong to this private project",
                    400
                );
            }
        }
    }

    // Validate due date
    let parsedDueDate;

    if (dueDate !== undefined) {
        if (dueDate === null || dueDate === "") {
            parsedDueDate = null;
        } else {
            parsedDueDate = new Date(dueDate);

            if (Number.isNaN(parsedDueDate.getTime())) {
                throw new AppError("Invalid due date", 400);
            }
        }
    }

    // Update task
    const updatedTask = await Prisma.task.update({
        where: {
            id: taskId,
        },
        data: {
            ...(title !== undefined && {
                title: title.trim(),
            }),

            ...(description !== undefined && {
                description,
            }),

            ...(status !== undefined && {
                status,
            }),

            ...(priority !== undefined && {
                priority,
            }),

            ...(assignedToMemberId !== undefined && {
                assignedToMemberId,
            }),

            ...(dueDate !== undefined && {
                dueDate: parsedDueDate,
            }),
        },
    });

    return res.status(200).json({
        success: true,
        message: "Task updated successfully",
        data: updatedTask,
    });
};




/**
 *  Update project 
 */

const updateProject = async (req, res) => {
    const { projectId } = req.params;

    // 1. Validate request body
    const validationResult = updateProjectSchema.safeParse(req.body);

    if (!validationResult.success) {
        const message = validationResult.error.issues
            .map((issue) => issue.message)
            .join(", ");

        throw new AppError(message, 400);
    }

    const updateData = validationResult.data;

    // 2. Start transaction
    const updatedProject = await Prisma.$transaction(async (tx) => {

        // Find existing project
        const project = await tx.project.findUnique({
            where: {
                id: projectId,
            },
            select: {
                id: true,
                name: true,
                workspaceId: true,
                startDate: true,
                dueDate: true,
            },
        });

        if (!project) {
            throw new AppError("Project not found.", 404);
        }

        // 3. Check workspace membership
        const membership = await tx.workspaceMember.findUnique({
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

        if (!membership) {
            throw new AppError(
                "You are not a member of this workspace.",
                403
            );
        }

        // 4. Check project ADMIN permission
        if (membership.role !== "OWNER") {
            const projectMembership =
                await tx.projectMember.findUnique({
                    where: {
                        projectId_workspaceMemberId: {
                            projectId,
                            workspaceMemberId: membership.id,
                        },
                    },
                    select: {
                        role: true,
                    },
                });

            if (
                !projectMembership ||
                projectMembership.role !== "ADMIN"
            ) {
                throw new AppError(
                    "You are not authorized to update this project.",
                    403
                );
            }
        }

        // 5. Validate start date and due date together
        const effectiveStartDate =
            updateData.startDate !== undefined
                ? updateData.startDate
                : project.startDate;

        const effectiveDueDate =
            updateData.dueDate !== undefined
                ? updateData.dueDate
                : project.dueDate;

        if (
            effectiveStartDate &&
            effectiveDueDate &&
            effectiveDueDate < effectiveStartDate
        ) {
            throw new AppError(
                "Due date cannot be earlier than start date.",
                400
            );
        }

        // 6. Prepare update data
        const data = { ...updateData };

        if (data.description !== undefined) {
            data.description = data.description?.trim() || null;
        }

        // 7. Update project
        return await tx.project.update({
            where: {
                id: projectId,
            },
            data,
        });
    });

    // 8. Send response
    return res.status(200).json({
        success: true,
        message: "Project updated successfully.",
        data: updatedProject,
    });
};



/**
 * Delete Project
 * 
 */

const deleteProject = async (req, res) => {

    const { projectId } = req.params;

    const deletedProject = await Prisma.$transaction(async (tx) => {

        // 1. Find project
        const project = await tx.project.findUnique({
            where: {
                id: projectId,
            },
            select: {
                id: true,
                name: true,
                workspaceId: true,
            },
        });

        if (!project) {
            throw new AppError("Project not found.", 404);
        }

        // 2. Check workspace membership
        const membership = await tx.workspaceMember.findUnique({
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

        if (!membership) {
            throw new AppError(
                "You are not a member of this workspace.",
                403
            );
        }

        // 3. Workspace OWNER can delete any project
        if (membership.role !== "OWNER") {

            // 4. Check project ADMIN permission
            const projectMembership =
                await tx.projectMember.findUnique({
                    where: {
                        projectId_workspaceMemberId: {
                            projectId,
                            workspaceMemberId: membership.id,
                        },
                    },
                    select: {
                        role: true,
                    },
                });

            if (
                !projectMembership ||
                projectMembership.role !== "ADMIN"
            ) {
                throw new AppError(
                    "You are not authorized to delete this project.",
                    403
                );
            }
        }

        // 5. Permanently delete project
        // Related ProjectMembers, Tasks and TaskAttachments
        // are deleted automatically through cascade.
        await tx.project.delete({
            where: {
                id: projectId,
            },
        });

        return project;
    });

    return res.status(200).json({
        success: true,
        message: "Project deleted permanently.",
        data: {
            id: deletedProject.id,
            name: deletedProject.name,
        },
    });
};


/**
 * Add member in a project
 * /api/projects/:projectId/members
 */


// Add project member
const addProjectMember = async (req, res) => {
    const { projectId } = req.params;
    const { workspaceMemberId, role = "MEMBER" } = req.body;

    if (!workspaceMemberId || typeof workspaceMemberId !== "string") {
        throw new AppError("Workspace member ID is required.", 400);
    }

    if (!["ADMIN", "MEMBER"].includes(role)) {
        throw new AppError("Role must be ADMIN or MEMBER.", 400);
    }

    const result = await Prisma.$transaction(async (tx) => {
        // 1. Find project
        const project = await tx.project.findUnique({
            where: { id: projectId },
            select: {
                id: true,
                workspaceId: true,
            },
        });

        if (!project) {
            throw new AppError("Project not found.", 404);
        }

        // 2. Verify requesting user's workspace membership
        const requester = await tx.workspaceMember.findUnique({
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

        if (!requester) {
            throw new AppError(
                "You are not a member of this workspace.",
                403
            );
        }

        // 3. Only workspace OWNER or project ADMIN can add members
        if (requester.role !== "OWNER") {
            const requesterProjectMembership =
                await tx.projectMember.findUnique({
                    where: {
                        projectId_workspaceMemberId: {
                            projectId,
                            workspaceMemberId: requester.id,
                        },
                    },
                    select: { role: true },
                });

            if (
                !requesterProjectMembership ||
                requesterProjectMembership.role !== "ADMIN"
            ) {
                throw new AppError(
                    "You are not authorized to manage project members.",
                    403
                );
            }
        }

        // 4. Verify target member belongs to the same workspace
        const targetMember = await tx.workspaceMember.findUnique({
            where: {
                id: workspaceMemberId,
            },
            select: {
                id: true,
                workspaceId: true,
            },
        });

        if (
            !targetMember ||
            targetMember.workspaceId !== project.workspaceId
        ) {
            throw new AppError(
                "The specified member does not belong to this workspace.",
                404
            );
        }

        // 5. Prevent duplicate project membership
        const existingMembership = await tx.projectMember.findUnique({
            where: {
                projectId_workspaceMemberId: {
                    projectId,
                    workspaceMemberId,
                },
            },
        });

        if (existingMembership) {
            throw new AppError(
                "This member already belongs to the project.",
                409
            );
        }

        // 6. Create project membership
        return await tx.projectMember.create({
            data: {
                projectId,
                workspaceMemberId,
                role,
            },
            include: {
                workspaceMember: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });
    });

    return res.status(201).json({
        success: true,
        message: "Project member added successfully.",
        data: result,
    });
};




/**
 * Delete  member in a project
 * /api/projects/:projectId/members
 */

// Delete project member
const deleteProjectMember = async (req, res) => {
    const { projectId, workspaceMemberId } = req.params;

    const deletedMembership = await Prisma.$transaction(async (tx) => {
        // 1. Find project
        const project = await tx.project.findUnique({
            where: { id: projectId },
            select: {
                id: true,
                workspaceId: true,
            },
        });

        if (!project) {
            throw new AppError("Project not found.", 404);
        }

        // 2. Verify requesting user's workspace membership
        const requester = await tx.workspaceMember.findUnique({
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

        if (!requester) {
            throw new AppError(
                "You are not a member of this workspace.",
                403
            );
        }

        // 3. Only workspace OWNER or project ADMIN can remove members
        if (requester.role !== "OWNER") {
            const requesterProjectMembership =
                await tx.projectMember.findUnique({
                    where: {
                        projectId_workspaceMemberId: {
                            projectId,
                            workspaceMemberId: requester.id,
                        },
                    },
                    select: { role: true },
                });

            if (
                !requesterProjectMembership ||
                requesterProjectMembership.role !== "ADMIN"
            ) {
                throw new AppError(
                    "You are not authorized to manage project members.",
                    403
                );
            }
        }

        // 4. Find target project membership
        const targetMembership = await tx.projectMember.findUnique({
            where: {
                projectId_workspaceMemberId: {
                    projectId,
                    workspaceMemberId,
                },
            },
            select: {
                id: true,
                role: true,
                workspaceMember: {
                    select: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });

        if (!targetMembership) {
            throw new AppError(
                "This member does not belong to the project.",
                404
            );
        }

        // 5. Prevent removal of the last project ADMIN
        if (targetMembership.role === "ADMIN") {
            const adminCount = await tx.projectMember.count({
                where: {
                    projectId,
                    role: "ADMIN",
                },
            });

            if (adminCount <= 1) {
                throw new AppError(
                    "Cannot remove the last project ADMIN. Assign another ADMIN first.",
                    400
                );
            }
        }

        // 6. Delete membership
        await tx.projectMember.delete({
            where: {
                projectId_workspaceMemberId: {
                    projectId,
                    workspaceMemberId,
                },
            },
        });

        return targetMembership;
    });

    return res.status(200).json({
        success: true,
        message: "Project member removed successfully.",
        data: deletedMembership,
    });
};



// ============================================
// DELETE TASK
// DELETE /api/projects/:projectId/tasks/:taskId
// ============================================

const deleteTask = async (req, res) => {
    const { projectId, taskId } = req.params;

    // Find project
    const project = await Prisma.project.findUnique({
        where: {
            id: projectId,
        },
        select: {
            id: true,
            workspaceId: true,
            status: true,
        },
    });

    if (!project) {
        throw new AppError("Project not found", 404);
    }

    if (project.status !== "ACTIVE") {
        throw new AppError(
            "Tasks can only be deleted in active projects",
            400
        );
    }

    // Find workspace membership
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId: project.workspaceId,
            },
        },
    });

    if (!currentMembership) {
        throw new AppError("You are not a workspace member", 403);
    }

    // Check project membership
    const projectMembership = await Prisma.projectMember.findUnique({
        where: {
            projectId_workspaceMemberId: {
                projectId,
                workspaceMemberId: currentMembership.id,
            },
        },
    });

    const isOwner = currentMembership.role === "OWNER";
    const isAdmin = projectMembership?.role === "ADMIN";

    if (!isOwner && !projectMembership) {
        throw new AppError(
            "You do not have access to this project",
            403
        );
    }

    // Find task
    const task = await Prisma.task.findFirst({
        where: {
            id: taskId,
            projectId,
        },
    });

    if (!task) {
        throw new AppError("Task not found", 404);
    }

    // Check deletion permission
    const canDeleteAnyTask = isOwner || isAdmin;

    if (
        !canDeleteAnyTask &&
        task.assignedToMemberId !== currentMembership.id
    ) {
        throw new AppError(
            "You can only delete tasks assigned to you",
            403
        );
    }

    // Delete task
    await Prisma.task.delete({
        where: {
            id: taskId,
        },
    });

    return res.status(200).json({
        success: true,
        message: "Task deleted successfully",
    });
};







/**
 * Get project task
 * Get /api/:projectId/tasks
 */

const getProjectTasks = async (req, res) => {
    const { projectId } = req.params;

    // 1. Find the project and its workspace
    const project = await Prisma.project.findUnique({
        where: {
            id: projectId,
        },
        select: {
            id: true,
            workspaceId: true,
            visibility: true,
        },
    });

    if (!project) {
        throw new AppError("Project not found.", 404);
    }

    // 2. Check workspace membership
    const membership = await Prisma.workspaceMember.findUnique({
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

    if (!membership) {
        throw new AppError(
            "You are not a member of this workspace.",
            403
        );
    }

    // 3. Check project visibility
    if (membership.role !== "OWNER") {
        const projectMembership = await Prisma.projectMember.findUnique({
            where: {
                projectId_workspaceMemberId: {
                    projectId,
                    workspaceMemberId: membership.id,
                },
            },
        });

        if (
            project.visibility === "PRIVATE" &&
            !projectMembership
        ) {
            throw new AppError(
                "You do not have access to this project.",
                403
            );
        }
    }

    // 4. Fetch all project tasks
    const tasks = await Prisma.task.findMany({
        where: {
            projectId,
        },
        include: {
            createdBy: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            },
            assignedTo: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    return res.status(200).json({
        success: true,
        message: "All tasks fetched successfully.",
        data: tasks,
    });
};


// ============================================
// EXPORT CONTROLLER
// ============================================

export default {
    createProject,
    createTask,
    getProjectById,
    getProjectMembers,
    getProjectTasks,
    addProjectMember,
    deleteProjectMember,
    getTaskById,
    updateTask,
    deleteProject,
    updateProject,
    deleteTask,
};