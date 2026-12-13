import {z} from "zod"

export const registerSchema=z.object({
    name:z
    .string()
    .trim()
    .min(5,"Name must contain at least 5 character")
    .max(20,"Name cannot exceed 20 characters"),

    email:z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .regex( /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,"Invalid email format")
    .transform((value)=> value.toLowerCase()),

    password: z
    .string()
    .min(5,"Password must contain at least 5 characters")
    .max(72,"Password cannot exceed 72 characters"),

})

export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Invalid email address"),

    password: z
        .string()
        .min(1, "Password is required"),
});