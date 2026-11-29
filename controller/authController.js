import Client from "../model/userModel.js"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"


export const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            console.log("All fields are required");
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const existUser = await Client.findOne({ email: email });
        if (existUser) {
            console.log("user already exist");
            return res.status(400).json({
                success: false,
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await Client.create({
            name: name,
            email: email,
            password: hashedPassword,
            role: "user"
        });

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            name: user.name,
            email: user.email,
            role: user.role
        });
    }
    catch (err) {
        next(err);
    }
}

const tokenGenerate = (userId, role) => {
    const AccessToken = jwt.sign(
        { userId: userId, role: role },
        process.env.ACCESS_TOKEN,
        { expiresIn: "20m" }
    );

    const RefreshToken = jwt.sign(
        { userId: userId, role: role },
        process.env.REFRESH_TOKEN,
        { expiresIn: "7d" }
    );

    return { AccessToken, RefreshToken }
}

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
};

export const refreshAccessToken = async (req, res, next) => {
    try {
        const RefreshToken = req.cookies.RefreshToken;
        if (!RefreshToken) {
            return res.status(401).json({
                success: false,
                message: "No refresh token"
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(RefreshToken, process.env.REFRESH_TOKEN);
        } catch (err) {
            res.clearCookie("RefreshToken", cookieOptions);
            return res.status(401).json({
                success: false,
                message: "Invalid or expired RefreshToken"
            });
        }

        const userId = decoded.userId;
        const user = await Client.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.refreshToken !== RefreshToken) {
            res.clearCookie("RefreshToken", cookieOptions);
            return res.status(403).json({
                success: false,
                message: "Invalid RefreshToken"
            });
        }

        const newAccesstoken = jwt.sign(
            { userId: userId, role: user.role },
            process.env.ACCESS_TOKEN,
            { expiresIn: "20m" }
        );

        res.status(200).json({
            success: true,
            message: "new Access Token generated successfully",
            newAccesstoken,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                departmentId: user.departmentId,
                status: user.status,
                workingHours: user.workingHours
            }
        });
    }
    catch (err) {
        next(err);
    }
}

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const existuser = await Client.findOne({ email: email });
        if (!existuser) {
            return res.status(404).json({
                success: false,
                message: "User does not exist"
            });
        }

        if (existuser.lockUntil && existuser.lockUntil > new Date()) {
            return res.status(403).json({
                success: false,
                message: "Account locked due to multiple failed attempts. Try again shortly."
            });
        }

        const newPassword = await bcrypt.compare(password, existuser.password);

        if (!newPassword) {
            existuser.failedLoginAttempts = existuser.failedLoginAttempts + 1;
            if (existuser.failedLoginAttempts >= 5) {
                existuser.lockUntil = new Date(Date.now() + 60 * 1000);
            }

            await existuser.save();

            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const { AccessToken, RefreshToken } = tokenGenerate(existuser._id, existuser.role);
        existuser.refreshToken = RefreshToken;
        existuser.lastLoginAt = new Date();
        existuser.failedLoginAttempts = 0;
        existuser.lockUntil = null;

        await existuser.save();

        res.cookie("RefreshToken", RefreshToken, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        res.status(200).json({
            success: true,
            message: "Login Successfully",
            AccessToken,
            user: {
                _id: existuser._id,
                name: existuser.name,
                email: existuser.email,
                role: existuser.role,
                departmentId: existuser.departmentId,
                status: existuser.status,
                workingHours: existuser.workingHours
            },
        });
    }
    catch (err) {
        next(err);
    }
}

export const logout = async (req, res, next) => {
    try {
        const RefreshToken = req.cookies.RefreshToken;
        if (!RefreshToken) {
            res.clearCookie("RefreshToken", cookieOptions);
            return res.status(200).json({
                success: true,
                message: "Logged out successfully"
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(RefreshToken, process.env.REFRESH_TOKEN);
        }
        catch (err) {
            res.clearCookie("RefreshToken", cookieOptions);
            return res.status(200).json({
                success: true,
                message: "Logged out successfully"
            });
        }

        const userId = decoded.userId;
        const user = await Client.findById(userId);
        if (user && user.refreshToken === RefreshToken) {
            user.refreshToken = null;
            await user.save();
        }

        res.clearCookie("RefreshToken", cookieOptions);

        res.status(200).json({
            success: true,
            message: "logout successfully"
        });
    }
    catch (err) {
        next(err);
    }
}

export const createDepartmentAdmin = async (req, res, next) => {
    try {
        const { name, email, password, departmentId, workingHours } = req.body;
        if (!name || !email || !password || !departmentId || !workingHours) {
            console.log("All feilds are required");
            return res.status(400).json({
                success: false,
                messgage: "all feilds are required"
            });
        }

        const existUser = await Client.findOne({ email: email });
        if (existUser) {
            console.log("user already exist");
            return res.status(400).json({
                success: false,
                messgage: "user already exist"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await Client.create({
            name: name,
            email: email,
            password: hashedPassword,
            role: "department_admin",
            departmentId: departmentId,
            workingHours: workingHours
        });

        res.status(201).json({
            success: true,
            message: "user register successfully",
            name: user.name,
            email: user.email,
            role: user.role,
            departmentId: user.departmentId
        });

    }
    catch (err) {
        next(err);
    }
}

export const getAllDepartmentAdmins = async (req, res, next) => {
    try {
        const admins = await Client.find({ role: "department_admin" })
            .select("-password  -refreshToken")
            .populate("departmentId", "name");

        res.status(200).json({
            success: true,
            messsage: "Department Admins fetched successfully",
            count: admins.length,
            admins
        });
    }
    catch (err) {
        next(err);
    }
}