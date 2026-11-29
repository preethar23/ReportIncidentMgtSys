import { Server } from "socket.io"
import { socketAuth } from "./middleware/socketauthMiddleware.js";
import { setIO } from "./socketInstance.js";
import Client from "../model/userModel.js"

export const initSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    }
    );

    io.use(socketAuth);

    io.on("connection", async (socket) => {
        console.log("A user Connected", socket.id);

        socket.join(socket.user._id.toString());
        if (socket.user.role == "department_admin" && socket.user.departmentId) {
            socket.join(socket.user.departmentId.toString());
        }
        if (socket.user.role == "super_admin") {
            socket.join("super_admin");
        }

        try {
            await Client.findByIdAndUpdate(socket.user._id, {
                status: "online"
            });
        } catch (err) {
            console.error("Failed to set user online:", err.message);
        }

        socket.on("disconnect", async () => {
            try {
                await Client.findByIdAndUpdate(socket.user._id, {
                    status: "offline"
                });
            } catch (err) {
                console.error("Failed to set user offline:", err.message);
            }
        });
    });

    setIO(io);
    return io;
}