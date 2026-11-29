import Department from "../model/departmentModel.js"

export const createDepartment = async (req, res, next) => {
    try {
        const { name, keywords } = req.body;
        if (!name) {
            console.log("Department name is missing");
            return res.status(400).json({ success: false, message: "missing name" })
        }

        const department = await Department.create({ name, keywords });
        res.status(201).json({ success: true, message: "Department created successfully", department });
    }
    catch (err) {
        next(err);
    }
}

export const getAllDepartment = async (req, res, next) => {
    try {
        const departments = await Department.find({ isDeleted: false }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, message: "Departments fetched successfully", departments });
    }
    catch (err) {
        next(err);
    }
}

export const getDepartmentById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) {
            console.log("ID is missing");
            return res.status(404).json({ success: false, message: "ID missing" })
        }

        const department = await Department.findById(id);
        if (!department) {
            console.log("Department does not exist");
            return res.status(404).json({ success: false, message: "not found" })
        }
        res.status(200).json({ success: true, message: "Departments fetched successfully", department });
    }
    catch (err) {
        next(err);
    }
}

export const updateDepartment = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, keywords } = req.body;
        if (!id) {
            console.log("ID is missing");
            return res.status(400).json({ success: false, message: "ID missing" })
        }

        const existdepartment = await Department.findById(id);
        if (!existdepartment) {
            console.log("Department does not exist");
            return res.status(404).json({ success: false, message: "not found" })
        }

        const updateField = {};
        if (name) {
            updateField.name = name;
        }
        if (keywords !== undefined) {
            updateField.keywords = keywords;
        }

        const department = await Department.findByIdAndUpdate(id, updateField, { returnDocument: "after" });
        res.status(200).json({ success: true, message: "Departments updated successfully", department });
    }
    catch (err) {
        next(err);
    }
}

export const deleteDepartment = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) {
            console.log("ID is missing");
            return res.status(400).json({ success: false, message: "ID missing" })
        }

        const existdepartment = await Department.findById(id);
        if (!existdepartment) {
            console.log("Department does not exist");
            return res.status(404).json({ success: false, message: "not found" })
        }

        await Department.findByIdAndUpdate(id, { isDeleted: true });
        res.status(200).json({ success: true, message: "Departments deleted successfully" });
    }
    catch (err) {
        next(err);
    }
}