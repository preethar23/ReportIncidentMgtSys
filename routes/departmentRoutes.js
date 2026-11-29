import express from "express"
import { createDepartment, getAllDepartment, getDepartmentById, updateDepartment, deleteDepartment } from "../controller/departmentController.js"
import { restrictTo } from "../middleware/restrictTo.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { createDepartmentSchema } from "../validators/departmentValidator.js";


const departmentrouter = express.Router();

departmentrouter.post("/create", authMiddleware, restrictTo("super_admin"), validate(createDepartmentSchema), createDepartment);
departmentrouter.get("/getall", authMiddleware, getAllDepartment);
departmentrouter.get("/getone/:id", authMiddleware, getDepartmentById);
departmentrouter.patch("/update/:id", authMiddleware, restrictTo("super_admin"), updateDepartment);
departmentrouter.delete("/delete/:id", authMiddleware, restrictTo("super_admin"), deleteDepartment);

export default departmentrouter;