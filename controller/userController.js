import Client from "../model/userModel.js"


export const updateStatus = async (req, res,next) => {
    try {
        const { status } = req.body;
        const id = req.user._id;
        if (!status) {
            console.log("Missing status");
            return res.status(400).json({
                success: false,
                message: "Missing status"
            });
        }

        const includedStatus = ["online", "offline", "busy", "break"];
        if (!includedStatus.includes(status)) {
            console.log("Not matching status");
            return res.status(400).json({
                success: false,
                message: "status not found in array"
            });
        }

        const user = await Client.findByIdAndUpdate(id,
            { status: status },
            { returnDocument: "after" }
        );
        console.log("Status updated Successfully");
        res.status(200).json({
            success: true,
            message: "Status updated Successfully",
            status: user.status
        });
    }
    catch (err) {
        next(err);
    }

}

export const getMe = (req, res, next) => {
    try {
        const data = {
            _id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            departmentId: req.user.departmentId,
            status: req.user.status,
            workingHours: req.user.workingHours
        };

        res.status(200).json({
            success: true,
            message: "user's profile",
            data
        });
    }
    catch (err) {
        next(err);
    }
}