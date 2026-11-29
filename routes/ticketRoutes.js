import express from "express"
import { createTicket, getAllTickets, getTicketById, updateTicket, getDepartmentQueue, getDashboard, getTicketLogs, addComment, getComments, addAttachment } from "../controller/ticketController.js"
import { authMiddleware } from "../middleware/authMiddleware.js"
import { validate } from "../middleware/validate.js";
import { createTicketSchema, updateTicketSchema } from "../validators/ticketValidator.js";
import { upload } from "../middleware/upload.js";

const ticketrouter = express.Router();

ticketrouter.post("/ticketcreate", authMiddleware, validate(createTicketSchema), createTicket);
ticketrouter.get("/getalltickets", authMiddleware, getAllTickets);
ticketrouter.get("/getoneticket/:id", authMiddleware, getTicketById);
ticketrouter.patch("/updateticket/:id", authMiddleware, validate(updateTicketSchema), updateTicket);
ticketrouter.get("/department/:id/queue", authMiddleware, getDepartmentQueue);
ticketrouter.get("/getDashboard", authMiddleware, getDashboard);
ticketrouter.get("/getlogs/:id", authMiddleware, getTicketLogs);


ticketrouter.post("/addcomment/:id", authMiddleware, addComment);
ticketrouter.get("/getcomment/:id", authMiddleware, getComments);


ticketrouter.post("/attachment/:id", authMiddleware, upload.single("file"), addAttachment);

export default ticketrouter;