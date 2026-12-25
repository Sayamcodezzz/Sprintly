import { z } from "zod";

export const createTaskSchema = z.object({
    title: z.string().trim().min(1, "Title is required").max(150, "Title cannot exceed 150 characters"),
    description: z.string().trim().max(5000, "Description cannot exceed 5000 characters").nullish(),
    // Preserve default self-assignment when no assignee is supplied.
    assignedToMemberId: z.string().trim().min(1, "Assignee is required").nullish(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
    status: z.enum(["TODO", "IN_PROGRESS", "DONE", "HOLD"]).default("TODO"),
    // Null means no due date, not Unix epoch.
    dueDate: z.coerce.date({ error: "Due date is not a valid date" }).nullish(),
});
