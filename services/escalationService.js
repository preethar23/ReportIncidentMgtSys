import { emitTicketEscalated } from "../sockets/ticketEvents.js"
import Ticket from "../model/ticketModel.js"


export const runEscalationCheck = async () => {
    try {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

        const lastEscalated = await Ticket.find({
            status: "QUEUED",
            createdAt: { $lte: fiveMinutesAgo }
        });

        const nextPriority =
        {
            "low": "medium",
            "medium": "high",
            "high": "critical",
            "critical": "critical"
        }

        const priorityMap =
        {
            "low": 1,
            "medium": 2,
            "high": 3,
            "critical": 4
        }

        for (const escalated of lastEscalated) {
            const newPriority = nextPriority[escalated.priority];
            const newWeight = priorityMap[newPriority];

            const updateddata = await Ticket.findByIdAndUpdate(escalated._id, {
                "priority": newPriority,
                "priorityWeight": newWeight,
                "lastEscalatedAt": new Date()
            },
                {
                    returnDocument: "after"
                });

            emitTicketEscalated(updateddata);
        }
    }
    catch (err) {
        console.log(err);
    }
}