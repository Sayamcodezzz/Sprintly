import Prisma from "../config/db.js";
import {
    canBeAssignedInProject,
    requireProjectAccess,
} from "../services/access.service.js";
import AppError from "../utils/AppError.js";

// POST /api/projects/:projectId/tasks
const createTask = async (req, res) => {
    const { projectId } = req.params;
    const { title, description, assignedToMemberId, priority, status, dueDate } =
        req.body;

    // Loads the project, checks the caller can see it, and gives us the
    // caller's WorkspaceMember row for this project's workspace.
    const { project, membership } = await requireProjectAccess(
        req.user.id,
        projectId
    );

    if (!(await canBeAssignedInProject(project, assignedToMemberId))) {
        throw new AppError(
            "Assignee must be a member of this workspace (and of this project, if it is private).",
            400
        );
    }

    const task = await Prisma.task.create({
        data: {
            projectId: project.id,
            title,
            description,
            priority,
            status,
            dueDate,
            createdByMemberId: membership.id,
            assignedToMemberId,
        },
        select: {
            id: true,
            projectId: true,
            title: true,
            description: true,
            status: true,
            priority: true,
            dueDate: true,
            createdAt: true,
            createdBy: { select: { id: true, user: { select: { id: true, name: true } } } },
            assignedTo: { select: { id: true, user: { select: { id: true, name: true } } } },
        },
    });

    return res.status(201).json({
        success: true,
        message: "Task created successfully.",
        data: task,
    });
};

export default { createTask };
