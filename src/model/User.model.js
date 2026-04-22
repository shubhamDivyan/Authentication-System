import mongoose, { Schema } from "mongoose";


const UserSchema=new Schema({
    username:{
        type:String,
        required:[true,"Username is required"],
        unique:[true,"Username is unique"]
    },
    email:{
        type:String,
        required:[true,"email is required"],
        unique:[true,"email is unique"]
    },
    password:{
        type:String,
        required:[true,"password is required"]
    }
})

const userModel=mongoose.model("usercollection",UserSchema);

export default userModel;