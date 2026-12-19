import {Router } from "express";
import authenticate from "../middleware/auth.middleware.js";
import workspaceController  from "../controllers/workspace.controller.js";

const router = Router();


// create workspace
router.post("/",authenticate,workspaceController.createWorkspace);

// list of all workspace user belongs to
router.get("/",authenticate,workspaceController.getListOfAllWorkSpace);4

// list worksapce member 
router.get("/:workspaceId/members",authenticate,workspaceController.getWorkspaceMembers)

// list visible project details 
router.get( "/:workspaceId/projects",authenticate,workspaceController.getWorkSpaceProjects);

// worksapce statistics 
router.get("/:workspaceId/overview",authenticate,workspaceController.getWorkSpaceOverview)

// workspace details 
router.get("/:workspaceId",authenticate,workspaceController.getWorkspaceById);
export default router ;