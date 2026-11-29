import jwt from "jsonwebtoken"
import Client from "../model/userModel.js"

export const authMiddleware = async (req, res, next) => {
    try {
        const authtoken = req.headers.authorization;
        if (!authtoken || !authtoken.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Missing or invalid authorization header"
            });
        }

        const token = authtoken.split(" ")[1];
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Invalid Token"
            });
        }

        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN);
        if (!decoded) {
            return res.status(401).json({
                success: false,
                message: "Invalid Token"
            });
        }

        const user = await Client.findById(decoded.userId).select("-password -refreshToken");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "No user found"
            });
        }

        req.user = user;
        next();
    }
    catch (err) {
        if (err.name === "TokenExpiredError" || err.name === "JsonWebTokenError") {
            return res.status(401).json({
                success: false,
                message: err.name === "TokenExpiredError" ? "Access token expired" : "Invalid token"
            });
        }
        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
}