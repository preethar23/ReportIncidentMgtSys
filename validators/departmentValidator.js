import {z} from "zod"


export const createDepartmentSchema = z.object({
    name: z.string().min(2),
    keywords: z.array(z.string()),
});
