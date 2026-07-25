import mongoose from "mongoose";

// MongoDB Connection Helper with optional local fallback URI
let isConnected = false;

export async function connectDB() {
    if (isConnected) return;

    const mongoURI = process.env.MONGODB_URI || "mongodb://localhost:27017/randomconnect";
    try {
        await mongoose.connect(mongoURI);
        isConnected = true;
        console.log("MongoDB Connected Successfully!");

        // Safely drop legacy conflicting indexes if present in database
        try {
            await mongoose.connection.collection("users").dropIndex("telegramId_1");
        } catch (e) {
            // Index didn't exist or already dropped
        }
    } catch (err) {
        console.warn("MongoDB connection notice:", err.message);
    }
}

// User Schema
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    gender: { type: String, enum: ["Male", "Female", "Unspecified"], default: "Unspecified" },
    country: { type: String, default: "Global" },
    tier: { type: String, enum: ["free", "premium", "vip"], default: "free" },
    isVerified: { type: Boolean, default: false },
    otpCode: { type: String, default: null },
    otpExpires: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
});

// Friend Schema
const friendSchema = new mongoose.Schema({
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted"], default: "pending" },
    createdAt: { type: Date, default: Date.now }
});

// Direct Message Schema
const directMessageSchema = new mongoose.Schema({
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

// Match History Schema
const matchHistorySchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    partnerGender: String,
    partnerCountry: String,
    mode: { type: String, enum: ["text", "voice", "video"], default: "text" },
    durationSeconds: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

export const User = mongoose.model("User", userSchema);
export const Friend = mongoose.model("Friend", friendSchema);
export const DirectMessage = mongoose.model("DirectMessage", directMessageSchema);
export const MatchHistory = mongoose.model("MatchHistory", matchHistorySchema);
