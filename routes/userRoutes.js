import express from "express"
import { authMiddleware } from "../middleware/authMiddleware.js";
import { updateStatus, getMe } from "../controller/userController.js";
import { validate } from "../middleware/validate.js";
import { updateStatusSchema } from "../validators/userValidator.js";


const userrouter = express.Router();

userrouter.patch("/status", authMiddleware, validate(updateStatusSchema), updateStatus);
userrouter.get("/me", authMiddleware, getMe);

export default userrouter;