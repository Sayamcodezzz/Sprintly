import { Router } from "express";

import taskController from "../controllers/task.controller.js";
import authenticate from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { createTaskSchema } from "../validators/task.validator.js";

const router = Router();

// create a task in a project
router.post(
    "/:projectId/tasks",
    authenticate,
    validate(createTaskSchema),
    taskController.createTask
);

export default router;
