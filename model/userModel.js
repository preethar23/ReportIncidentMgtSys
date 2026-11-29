import mongoose from "mongoose";

const userSchema = mongoose.Schema({
    name:
    {
        type:String,
        trim:true
    },
    email:
    {
        type:String,
        required:true,
        unique:true
    },
    password:
    {
        type:String,
        required:true
    },
    role:
    {
        type:String,
        enum:["user","department_admin","super_admin"],
        required: true
    },
    departmentId:
    {
        type:mongoose.Schema.Types.ObjectId,
        ref:"Department"
    },
    status:
    {
        type:String,
        enum:["online","offline","busy","break"]
    },
    workingHours:
    {
       start: { type:String},
       end: { type:String}
    },
    refreshToken:
    {
        type: String,
        default:null
    },
    lastLoginAt:
    {
        type: Date
    },
    failedLoginAttempts:
    {
        type: Number,
        default: 0
    },
    lockUntil:
    {
        type: Date
    }
},
{timestamps:true});

userSchema.index({departmentId:1, role:1, status:1});

export default mongoose.model("Client",userSchema);