import { z } from "zod";

export const createTaskSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, "Title is required")
        .max(200, "Title cannot exceed 200 characters"),

    description: z
        .string()
        .trim()
        .max(5000, "Description cannot exceed 5000 characters")
        .optional(),

    // WorkspaceMember.id of the person doing the task (not User.id).
    assignedToMemberId: z.string().trim().min(1, "Assignee is required"),

    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
    status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).default("TODO"),

    dueDate: z.coerce.date({ error: "Due date is not a valid date" }).optional(),
});
