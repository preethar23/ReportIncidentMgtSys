import Ticket from "../model/ticketModel.js"
import Department from "../model/departmentModel.js"
import TicketLog from "../model/ticketLogModel.js"
import Client from "../model/userModel.js"
import TicketComment from "../model/ticketCommentModel.js"


import { tryAssignTicket } from "../services/assignmentService.js"
import { emitQueueUpdated, emitTicketResolved } from "../sockets/ticketEvents.js"

import { sendEmail } from "../services/emailService.js"
import { uploadToCloudinary } from "../services/attachmentService.js"


export const createTicket = async (req, res, next) => {
    try {
        const { title, description, priority, departmentId } = req.body;
        const createdBy = req.user._id;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: "Title is compulsory"
            });
        }

        const checkKeyword = `${title} ${description || ""}`.toLowerCase();

        const allDepartmentKey = await Department.find({ isDeleted: false });
        if (!allDepartmentKey || allDepartmentKey.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No active department found. Ask a super admin to create a department first."
            });
        }

        let matchedID = null;
        for (const dept of allDepartmentKey) {
            for (const keyword of dept.keywords || []) {
                const normalizedKeyword = keyword.toLowerCase().trim();
                if (normalizedKeyword && checkKeyword.includes(normalizedKeyword)) {
                    matchedID = dept._id;
                    break;
                }
            }
            if (matchedID) break;
        }

        if (!matchedID && departmentId) {
            const explicitDept = allDepartmentKey.find(
                (d) => d._id.toString() === departmentId.toString()
            );
            if (explicitDept) {
                matchedID = explicitDept._id;
            }
        }

        if (!matchedID) {
            return res.status(400).json({
                success: false,
                message: "No Department matched your keywords. Please include a department keyword or select a department."
            });
        }

        const priorityMap = {
            "critical": 4,
            "high": 3,
            "medium": 2,
            "low": 1
        };

        const effectivePriority = priority || "medium";
        const priorityWeight = priorityMap[effectivePriority];

        const slaHoursMap = {
            "critical": 1,
            "high": 4,
            "medium": 24,
            "low": 72
        };

        const slaHours = slaHoursMap[effectivePriority];

        const createticket = await Ticket.create({
            title: title,
            description: description || "",
            priority: effectivePriority,
            departmentId: matchedID,
            createdBy: createdBy,
            status: "QUEUED",
            priorityWeight: priorityWeight,
            slaDeadline: new Date(Date.now() + slaHours * 60 * 60 * 1000)
        });

        emitQueueUpdated(matchedID);

        const ticketassign = await tryAssignTicket(createticket._id, matchedID);
        const targetId = (ticketassign || createticket)._id;
        const finalTicket = await Ticket.findById(targetId)
            .populate("departmentId", "name keywords")
            .populate("assignedTo", "name email status")
            .populate("createdBy", "name email");

        res.status(201).json({
            success: true,
            message: "Ticket Created Successfully",
            finalTicket
        });
    }
    catch (err) {
        next(err);
    }
}

export const getAllTickets = async (req, res, next) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        let filter = {};
        if (req.user.role === "department_admin") {
            filter.departmentId = req.user.departmentId;
        } else if (req.user.role === "user") {
            filter.createdBy = req.user._id;
        } else if (req.query.departmentId) {
            filter.departmentId = req.query.departmentId;
        }

        if (req.query.status) {
            filter.status = req.query.status;
        }

        if (req.query.priority) {
            filter.priority = req.query.priority;
        }

        if (req.query.search) {
            filter.title = { $regex: req.query.search, $options: "i" };
        }

        const totalCount = await Ticket.countDocuments(filter);
        const totalPages = Math.ceil(totalCount / limit);

        const alltickets = await Ticket.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("departmentId", "name")
            .populate("assignedTo", "name email status")
            .populate("createdBy", "name email");

        return res.status(200).json({
            success: true,
            message: alltickets.length === 0 ? "No tickets found" : "Successfully Fetched All Documents",
            alltickets,
            totalCount,
            totalPages
        });
    }
    catch (err) {
        next(err);
    }
}

export const getTicketById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "id needed"
            });
        }

        const ticket = await Ticket.findById(id)
            .populate("departmentId", "name keywords")
            .populate("assignedTo", "name email status")
            .populate("createdBy", "name email role");

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "No record Find"
            });
        }

        const ticketDeptId = ticket.departmentId?._id?.toString() || ticket.departmentId?.toString();
        const ticketCreatorId = ticket.createdBy?._id?.toString() || ticket.createdBy?.toString();

        if (req.user.role === "department_admin" && ticketDeptId !== req.user.departmentId?.toString()) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (req.user.role === "user" && ticketCreatorId !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Successfully Fetched Ticket",
            ticket
        });
    }
    catch (err) {
        next(err);
    }
}

export const updateTicket = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { newstatus } = req.body;
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "id needed"
            });
        }

        if (!newstatus) {
            return res.status(400).json({
                success: false,
                message: "newStatus is required"
            });
        }

        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "No record Find"
            });
        }

        const oldStatus = ticket.status;

        const validStatuses = ["OPEN", "QUEUED", "ASSIGNED", "IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "CLOSED"];
        if (!validStatuses.includes(newstatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value"
            });
        }

        if (req.user.role === "user") {
            return res.status(403).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (req.user.role === "department_admin" && ticket.departmentId.toString() !== req.user.departmentId?.toString()) {
            return res.status(403).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const updateFields = {
            status: newstatus
        };

        if (newstatus === "RESOLVED" || newstatus === "CLOSED") {
            updateFields.resolvedAt = new Date();
            if (ticket.slaDeadline && Date.now() > ticket.slaDeadline) {
                updateFields.slaBreached = true;
            }
        }

        const update = await Ticket.findByIdAndUpdate(id,
            updateFields,
            { returnDocument: "after" })
            .populate("departmentId", "name keywords")
            .populate("assignedTo", "name email status")
            .populate("createdBy", "name email");

        await TicketLog.create({
            ticketId: id,
            oldStatus: oldStatus,
            newStatus: newstatus,
            changedBy: req.user._id
        });

        if (newstatus === "RESOLVED" || newstatus === "CLOSED") {
            emitTicketResolved(ticket.createdBy.toString(), update);
            emitQueueUpdated(ticket.departmentId);
            const checkstatus = await Ticket.findOne({
                departmentId: ticket.departmentId,
                status: "QUEUED"
            }).sort({ priorityWeight: -1, createdAt: 1 });

            if (checkstatus) {
                await tryAssignTicket(checkstatus._id, checkstatus.departmentId);
            }

            const ticketOwner = await Client.findById(ticket.createdBy);
            if (ticketOwner?.email) {
                await sendEmail(
                    ticketOwner.email,
                    "Your ticket has been resolved",
                    `Your ticket "${ticket.title}" has been marked as ${newstatus}.`
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Successfully updated the ticket",
            title: update.title,
            description: update.description,
            priority: update.priority,
            departmentId: update.departmentId,
            assignedTo: update.assignedTo,
            status: update.status,
            ticket: update
        });
    }
    catch (err) {
        next(err);
    }
}

export const getDepartmentQueue = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "id is missing"
            });
        }

        const ticket = await Ticket.find({ departmentId: id, status: "QUEUED" })
            .sort({ priorityWeight: -1, createdAt: 1 })
            .populate("departmentId", "name")
            .populate("createdBy", "name email");

        res.status(200).json({
            success: true,
            message: ticket.length === 0 ? "Queue is empty" : "All Records fetched successfully",
            ticket
        });
    }
    catch (err) {
        next(err);
    }
}

export const getDashboard = async (req, res, next) => {
    try {
        const scopeFilter = {};
        const adminFilter = { role: "department_admin", status: "online" };

        if (req.user.role === "department_admin" && req.user.departmentId) {
            scopeFilter.departmentId = req.user.departmentId;
            adminFilter.departmentId = req.user.departmentId;
        } else if (req.user.role === "user") {
            scopeFilter.createdBy = req.user._id;
        }

        const openTickets = await Ticket.countDocuments({
            ...scopeFilter,
            status: { $in: ["OPEN", "QUEUED", "ASSIGNED", "IN_PROGRESS", "WAITING_FOR_USER"] }
        });

        const startofDay = new Date();
        startofDay.setHours(0, 0, 0, 0);
        const endofDay = new Date();
        endofDay.setHours(23, 59, 59, 999);

        const closedToday = await Ticket.countDocuments({
            ...scopeFilter,
            status: { $in: ["RESOLVED", "CLOSED"] },
            resolvedAt: { $gte: startofDay, $lte: endofDay }
        });

        const queueLength = await Ticket.countDocuments({
            ...scopeFilter,
            status: "QUEUED"
        });

        const availableAdmins = await Client.countDocuments(adminFilter);

        const resolvedTickets = await Ticket.find({
            ...scopeFilter,
            status: { $in: ["RESOLVED", "CLOSED"] },
            resolvedAt: { $exists: true, $ne: null }
        });

        const slaBreaches = await Ticket.countDocuments({
            ...scopeFilter,
            slaBreached: true
        });

        let totalTime = 0;
        for (const resolve of resolvedTickets) {
            totalTime = totalTime + (resolve.resolvedAt - resolve.createdAt);
        }

        const avgResolutionTime = resolvedTickets.length === 0 ? 0 : totalTime / resolvedTickets.length;

        res.status(200).json({
            success: true,
            message: "dashboard metrics fetched",
            openTickets,
            closedToday,
            queueLength,
            availableAdmins,
            avgResolutionTime,
            slaBreaches
        });
    }
    catch (err) {
        next(err);
    }
}

export const getTicketLogs = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "ID must be provided"
            });
        }

        const ticketlog = await TicketLog.find({ ticketId: id })
            .sort({ createdAt: 1 })
            .populate("changedBy", "name email role");

        res.status(200).json({
            success: true,
            message: "Ticket Logs fetched Successfully",
            ticketlog
        });
    }
    catch (err) {
        next(err);
    }
}

export const addComment = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { comment } = req.body;
        if (!comment) {
            return res.status(400).json({
                success: false,
                message: "no comment passed"
            });
        }

        const created = await TicketComment.create({
            ticketId: id,
            comment: comment,
            createdBy: req.user._id
        });

        const add = await TicketComment.findById(created._id).populate("createdBy", "name email role");

        res.status(201).json({
            success: true,
            message: "Comment added successfully",
            add
        });
    }
    catch (err) {
        next(err);
    }
}

export const getComments = async (req, res, next) => {
    try {
        const { id } = req.params;

        const comment = await TicketComment.find({ ticketId: id })
            .sort({ createdAt: 1 })
            .populate("createdBy", "name email role");

        res.status(200).json({
            success: true,
            message: "Getting Comments Successfully",
            comment
        });
    }
    catch (err) {
        next(err);
    }
}

export const addAttachment = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No File"
            });
        }

        const result = await uploadToCloudinary(req.file.buffer);

        const updatedTicket = await Ticket.findByIdAndUpdate(id,
            { $push: { attachments: result.secure_url } },
            { returnDocument: "after" }
        )
            .populate("departmentId", "name keywords")
            .populate("assignedTo", "name email status")
            .populate("createdBy", "name email");

        res.status(200).json({
            success: true,
            message: "File added into Database SuccessFully",
            updatedTicket
        });
    }
    catch (err) {
        next(err);
    }
}
