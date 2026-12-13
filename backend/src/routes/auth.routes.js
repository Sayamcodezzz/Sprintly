
import { Router } from "express";
import validate from "../middleware/validate.middleware.js";

import register, {
    verifyEmailOTPController,
    resendOTPController,
} from "../controllers/auth.controller.js";
import { loginController } from "../controllers/auth.controller.js";
import { loginSchema } from "../validators/auth.validator.js";

import { resendOTPSchema } from "../validators/resendOTP.validator.js";
import { registerSchema } from "../validators/auth.validator.js";
import { verifyEmailSchema } from "../validators/emailVerification.validator.js";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post( "/login",validate(loginSchema),loginController);

router.post("/verify-email",validate(verifyEmailSchema), verifyEmailOTPController);

router.post( "/resend-otp",  validate(resendOTPSchema),resendOTPController);

export default router;
