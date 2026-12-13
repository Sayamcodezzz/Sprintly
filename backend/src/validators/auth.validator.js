import { z } from "zod";

// Trim and lower-case first, then validate. This is the one place emails are
// normalised, so services can rely on getting a clean value.
const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please provide a valid email address"));

export const registerSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(50, "Name cannot exceed 50 characters"),

    email: emailSchema,

    password: z
        .string()
        .min(8, "Password must contain at least 8 characters")
        // bcrypt only reads the first 72 *bytes* and silently ignores the rest.
        .refine(
            (value) => Buffer.byteLength(value, "utf8") <= 72,
            "Password is too long (maximum 72 bytes)"
        ),
});

export const loginSchema = z.object({
    email: emailSchema,
    password: z
        .string()
        .min(1, "Password is required")
        .max(128, "Password is too long"),
});

export const verifyEmailSchema = z.object({
    email: emailSchema,
    otp: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "OTP must contain exactly 6 digits"),
    // Credentials are submitted only after the user has received the OTP.
    name: z
        .string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(50, "Name cannot exceed 50 characters"),
    password: z
        .string()
        .min(8, "Password must contain at least 8 characters")
        .refine(
            (value) => Buffer.byteLength(value, "utf8") <= 72,
            "Password is too long (maximum 72 bytes)"
        ),
});

export const resendOTPSchema = z.object({
    email: emailSchema,
});
