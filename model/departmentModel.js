import mongoose from "mongoose"

const departmentSchema = mongoose.Schema({
    name:
    {
        type: String,
        unique: true
    },
    keywords:
    {
        type: [String]
    },
    isDeleted:
    {
        type: Boolean,
        default: false
    }


}, { timestamps: true });

export default mongoose.model("Department", departmentSchema);