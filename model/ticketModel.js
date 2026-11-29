import mongoose from "mongoose"


const ticketSchema = mongoose.Schema({
    title:
    {
        type: String,
        required: true
    },
    description:
    {
        type: String
    },
    priority:
    {
        type: String,
        enum: ["critical", "high", "medium", "low"],
        default: "medium"
    },
    departmentId:
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department"
    },
    assignedTo:
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Client"
    },
    status:
    {
        type: String,
        enum: ["OPEN", "QUEUED", "ASSIGNED", "IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "CLOSED"],
        default: "OPEN"
    },
    createdBy:
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Client"
    },
    priorityWeight:
    {
        type: Number,
        default: 2
    },
    resolvedAt:
    {
        type: Date
    },
    attachments:
    {
        type: [String]
    },
    lastEscalatedAt:
    {
        type: Date
    },
    slaDeadline:
    {
        type: Date
    },
    slaBreached:
    {
        type: Boolean,
        default: false
    }
},
    { timestamps: true });

ticketSchema.index({ departmentId: 1, status: 1 });
ticketSchema.index({ createdBy: 1 });

export default mongoose.model("Ticket", ticketSchema);