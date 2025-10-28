import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();
const userSchema = mongoose.Schema({
    name: String,
    email: String,
    password: String,
    phone: String,
    holdings: {
        type: [
            new mongoose.Schema({
                symbol: { type: String },
                quantity: { type: Number },
                average: { type: Number }
            }, { _id: false })
        ],
        default: []
    }
});
export const User = mongoose.model("User", userSchema);