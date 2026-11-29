import { z } from "zod"


export const updateStatusSchema = z.object({
    status: z.enum(["online", "offline", "busy", "break"]),
});
