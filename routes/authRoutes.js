import express from "express"
import { login, refreshAccessToken, register, logout, createDepartmentAdmin, getAllDepartmentAdmins } from "../controller/authController.js"
import { authMiddleware } from "../middleware/authMiddleware.js";
import { restrictTo } from "../middleware/restrictTo.js";
import { validate } from "../middleware/validate.js";   
import { registerSchema, loginSchema, AdminSchema } from "../validators/authValidator.js";

const authrouter = express.Router();

authrouter.post("/register",validate(registerSchema), register);
authrouter.post("/login", validate(loginSchema), login);
authrouter.post("/refreshtoken", refreshAccessToken);
authrouter.post("/logout", logout);
authrouter.post("/create-admin", authMiddleware, restrictTo("super_admin"), validate(AdminSchema), createDepartmentAdmin);
authrouter.get("/get-admin", authMiddleware, restrictTo("super_admin"), getAllDepartmentAdmins);



export default authrouter