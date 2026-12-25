import { Router } from "express";
import authenticate from "../middleware/auth.middleware.js";
import workspaceController from "../controllers/workspace.controller.js";
import roomController from "../controllers/room.controller.js";
import taskController from "../controllers/task.controller.js";

const router = Router();

router.post("/", authenticate, workspaceController.createWorkspace);
router.get("/", authenticate, workspaceController.getListOfAllWorkSpace);
router.post("/invitations/accept", authenticate, workspaceController.acceptWorkspaceInvite);
router.post("/:workspaceId/invitations", authenticate, workspaceController.createWorkspaceInvite);
router.patch("/:workspaceId", authenticate, workspaceController.updateWorkspace);

router.get("/:workspaceId/rooms", authenticate, roomController.listRooms);
router.post("/:workspaceId/rooms", authenticate, roomController.createRoom);
router.get("/:workspaceId/rooms/:roomId/members", authenticate, roomController.listRoomMembers);
router.patch("/:workspaceId/rooms/:roomId", authenticate, roomController.renameRoom);

router.get("/:workspaceId/members", authenticate, workspaceController.getWorkspaceMembers);
router.get("/:workspaceId/tasks", authenticate, taskController.listWorkspaceTasks);
router.get("/:workspaceId/projects", authenticate, workspaceController.getWorkSpaceProjects);
router.get("/:workspaceId/overview", authenticate, workspaceController.getWorkSpaceOverview);
router.get("/:workspaceId", authenticate, workspaceController.getWorkspaceById);

export default router;
