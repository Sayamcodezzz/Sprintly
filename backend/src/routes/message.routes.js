
import { Router } from "express";

import authenticate from "../middleware/auth.middleware.js";
import messageController from "../controllers/message.controller.js";

const router = Router();

router.get(
    "/workspaces/:workspaceId/rooms/:roomId/messages",
    authenticate,
    messageController.getRoomMessages
);

export default router;
