
import { z } from "zod";

const githubRepoUrlSchema = z
    .string()
    .url()
    .refine((value) => {
        try {
            const url = new URL(value);

            return (
                url.protocol === "https:" &&
                url.hostname === "github.com" &&
                /^\/[^/]+\/[^/]+\/?$/.test(url.pathname)
            );
        } catch {
            return false;
        }
    }, "Enter a valid GitHub repository URL.");

const projectSchema = z.object({
    name: z.string().trim().min(2).max(100),

    description: z.string().trim().nullable().optional(),

    visibility: z.enum(["PUBLIC", "PRIVATE"]).optional(),

    githubRepoUrl: githubRepoUrlSchema.nullable().optional(),

    startDate: z.coerce.date().nullable().optional(),

    dueDate: z.coerce.date().nullable().optional(),

    memberIds: z.array(z.string().min(1)).optional().default([]),
});

export const updateProjectSchema = projectSchema
    .omit({
        memberIds: true,
    })
    .partial()
    .refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one field is required to update the project.",
        }
    );

export default projectSchema;
