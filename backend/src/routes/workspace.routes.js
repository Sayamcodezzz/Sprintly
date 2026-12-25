import { Router } from "express";
import authenticate from "../middleware/auth.middleware.js";
import workspaceController from "../controllers/workspace.controller.js";
import roomController from "../controllers/room.controller.js";

const router = Router();

// Create a workspace.
router.post("/", authenticate, workspaceController.createWorkspace);

// List workspaces the authenticated user belongs to.
router.get("/", authenticate, workspaceController.getListOfAllWorkSpace);

// Workspace rooms must be registered before the generic workspace detail route.
router.get("/:workspaceId/rooms", authenticate, roomController.listRooms);
router.post("/:workspaceId/rooms", authenticate, roomController.createRoom);

// Workspace members, projects and overview.
router.get("/:workspaceId/members", authenticate, workspaceController.getWorkspaceMembers);
router.get("/:workspaceId/projects", authenticate, workspaceController.getWorkSpaceProjects);
router.get("/:workspaceId/overview", authenticate, workspaceController.getWorkSpaceOverview);
router.get("/:workspaceId", authenticate, workspaceController.getWorkspaceById);

export default router;
