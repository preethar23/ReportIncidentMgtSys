import {z} from "zod"


export const createTicketSchema = z.object({
    title: z.string().min(3),
    description: z.string().optional(),
    priority: z.enum(["critical", "high", "medium", "low"]).optional(),
    departmentId: z.string().optional()
});


export const updateTicketSchema = z.object({
    newstatus: z.enum(["OPEN", "QUEUED", "ASSIGNED", "IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "CLOSED"])
});