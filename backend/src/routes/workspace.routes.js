import {Router } from "express";
import authenticate from "../middleware/auth.middleware.js";
import workspaceController  from "../controllers/workspace.controller.js";

const router = Router();

router.post("/",authenticate,workspaceController.createWorkspace);
router.get("/",authenticate,workspaceController.getWorkSpace);
router.get("/:workspaceId/members",authenticate,workspaceController.getWorkspaceMembers)

export default router ;