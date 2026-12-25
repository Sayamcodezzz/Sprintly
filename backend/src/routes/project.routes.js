
import { Router } from "express";
import authenticate from "../middleware/auth.middleware.js";
import projectController from "../controllers/project.controller.js";
import taskController from "../controllers/task.controller.js";
import validate from "../middleware/validate.middleware.js";
import { createTaskSchema } from "../validators/task.validator.js";

const router = Router();

// ==========================================
// PROJECT ROUTES
// ==========================================

// Project creation
router.post(
    "/workspaces/:workspaceId/projects",
    authenticate,
    projectController.createProject
);

// Get project details
router.get(
    "/projects/:projectId",
    authenticate,
    projectController.getProjectById
);

// Get all project members
router.get(
    "/projects/:projectId/members",
    authenticate,
    projectController.getProjectMembers
);

// Add project member
router.post(
    "/projects/:projectId/members",
    authenticate,
    projectController.addProjectMember
);

// Delete project member
router.delete(
    "/projects/:projectId/members/:workspaceMemberId",
    authenticate,
    projectController.deleteProjectMember
);

// Update project
router.patch(
    "/projects/:projectId",
    authenticate,
    projectController.updateProject
);

// Permanently delete project
router.delete(
    "/projects/:projectId",
    authenticate,
    projectController.deleteProject
);

// ==========================================
// TASK ROUTES
// ==========================================

// Task creation
router.post(
    "/projects/:projectId/tasks",
    authenticate,
    validate(createTaskSchema),
    taskController.createTask
);

// Get all project tasks
router.get(
    "/projects/:projectId/tasks",
    authenticate,
    projectController.getProjectTasks
);

// Get a particular task
router.get(
    "/projects/:projectId/tasks/:taskId",
    authenticate,
    projectController.getTaskById
);

// Update task
router.patch(
    "/projects/:projectId/tasks/:taskId",
    authenticate,
    projectController.updateTask
);

// Delete task
router.delete(
    "/projects/:projectId/tasks/:taskId",
    authenticate,
    projectController.deleteTask
);

export default router;
