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

export default router;
