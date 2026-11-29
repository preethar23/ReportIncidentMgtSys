import {z} from "zod"


export const registerSchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6)
});

export const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6)
});

export const AdminSchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    departmentId:z.string().min(1),
    workingHours:z.object({start:z.string(), end: z.string()})
});