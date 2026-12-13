import { z } from "zod";

export const verifyEmailSchema = z.object({
    email: z.string().trim().email("Invalid email address"),
    otp: z.string().regex(
        /^\d{6}$/,
        "OTP must contain exactly 6 digits"
    ),
});