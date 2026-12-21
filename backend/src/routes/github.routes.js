
import { Router } from "express";

import authenticate from "../middleware/auth.middleware.js";

import {
    connectGitHub,
    githubCallback,
    getRepositories,
} from "../controllers/github.controller.js";

const router = Router();

router.get("/callback", githubCallback);

router.get("/connect", authenticate, connectGitHub);

router.get("/repositories", authenticate, getRepositories);

export default router;
