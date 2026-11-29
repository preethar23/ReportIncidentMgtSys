import "./config/env.js";

console.log("CLOUD_NAME:", process.env.CLOUDINARY_CLOUD_NAME);
console.log("API_KEY:", process.env.CLOUDINARY_API_KEY);


import express from "express";
import { connectDB } from "./config/db.js";

import http from "http";
import cors from "cors";

import { initSocket } from "./sockets/serverSocket.js";

import departmentrouter from "./routes/departmentRoutes.js";
import authrouter from "./routes/authRoutes.js";
import ticketrouter from "./routes/ticketRoutes.js";
import userrouter from "./routes/userRoutes.js";

import { errorHandler } from "./middleware/errorHandler.js";
import helmet from "helmet"

import cookieParser from "cookie-parser";

import "./jobs/scheduler.js";


const app = express();

// ─── CORS (must be BEFORE routes) ───────────────────────
// Frontend runs on http://localhost:3000
// Do NOT use origin: "*" when using cookies (RefreshToken)

const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : [])
];

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);

app.use(express.json());
app.use(cookieParser());
app.use(helmet());

connectDB();

const server = http.createServer(app);
const io = initSocket(server);

app.set("io", io);

app.use("/report/department", departmentrouter);
app.use("/report/auth", authrouter);
app.use("/report/ticket", ticketrouter);
app.use("/report/user", userrouter);

app.use(errorHandler);


server.listen(process.env.PORT, () => {
    console.log(`Server started at ${process.env.PORT}`);
});