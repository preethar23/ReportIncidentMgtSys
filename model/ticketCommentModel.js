import mongoose from "mongoose"


const ticketCommentSchema = mongoose.Schema({
    ticketId:
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Ticket"
    },
    comment:
    {
        type: String,
        required: true
    },
    createdBy:
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Client"
    }
},
    { timestamps: true });

export default mongoose.model("TicketComment", ticketCommentSchema);