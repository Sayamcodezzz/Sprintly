import { Router } from "express";

import {
    login,
    logout,
    refresh,
    register,
    resendOTP,
    verifyEmail,
} from "../controllers/auth.controller.js";
import validate from "../middleware/validate.middleware.js";
import authenticate from "../middleware/auth.middleware.js";
import {
    listSessions,
    revokeOtherSessions,
    revokeSession,
} from "../controllers/sessions.controller.js";
import {
    loginSchema,
    registerSchema,
    resendOTPSchema,
    verifyEmailSchema,
} from "../validators/auth.validator.js";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/verify-email", validate(verifyEmailSchema), verifyEmail);
router.post("/resend-otp", validate(resendOTPSchema), resendOTP);
router.post("/login", validate(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);

// Device/session management
router.get("/sessions", authenticate, listSessions);
router.delete("/sessions", authenticate, revokeOtherSessions);
router.delete("/sessions/:sessionId", authenticate, revokeSession);

export default router;
