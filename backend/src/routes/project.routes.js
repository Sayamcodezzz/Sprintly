import { Router } from "express";
import authenticate from "../middleware/auth.middleware.js";
import projectController from "../controllers/project.controller.js";

const router = Router();

// Project creation
router.post(
    "/workspaces/:workspaceId/projects",
    authenticate,
    projectController.createProject
);

// Task creation
router.post(
    "/projects/:projectId/tasks",
    authenticate,
    projectController.createTask
);

// return project details only if the logged-in user has permission to access the project.
router.get(
    "/projects/:projectId",
    authenticate,
    projectController.getProjectById
);
// get all project members 
router.get(
    "/projects/:projectId/members",
    authenticate,
    projectController.getProjectMembers
);

// get all the project tasks

router.get("/:projectId/tasks",authenticate,projectController.getProjectTasks)

// get the particular task 
router.get(
    "/projects/:projectId/tasks/:taskId",
    authenticate,
    projectController.getTaskById
);

// update task 
router.patch(
    "/projects/:projectId/tasks/:taskId",
    authenticate,
    projectController.updateTask
);


// delete task 
router.delete(
    "/projects/:projectId/tasks/:taskId",
    authenticate,
    projectController.deleteTask
);

export default router;