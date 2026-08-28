import mongoose from "mongoose";

let isConnected = false;

export async function connectDB() {
    if (isConnected) return;

    const mongoURI = process.env.MONGODB_URI || "mongodb://localhost:27017/randomconnect";
    try {
        await mongoose.connect(mongoURI);
        isConnected = true;
        console.log("[db] MongoDB connected.");

        // Drop legacy conflicting indexes if present
        try {
            await mongoose.connection.collection("users").dropIndex("telegramId_1");
        } catch {
            // Index not present — ignore
        }

        // Fix #6: Apply optional TTL index to DirectMessage.createdAt
        // Set DM_TTL_DAYS in env to auto-expire old messages (e.g. 90).
        // Leave unset (or 0) to keep messages indefinitely.
        const ttlDays = parseInt(process.env.DM_TTL_DAYS || "0", 10);
        if (ttlDays > 0) {
            const ttlSeconds = ttlDays * 24 * 60 * 60;
            try {
                await mongoose.connection.collection("directmessages").createIndex(
                    { createdAt: 1 },
                    { expireAfterSeconds: ttlSeconds, name: "dm_ttl" }
                );
                console.log(`[db] DM TTL index set: messages expire after ${ttlDays} day(s).`);
            } catch (indexErr) {
                // Index may already exist with a different TTL — log and continue
                console.warn("[db] DM TTL index warning:", indexErr.message);
            }
        }

    } catch (err) {
        // Crash hard in production — running without DB is worse than not running
        if (process.env.NODE_ENV === "production") {
            console.error("[db] FATAL: MongoDB connection failed:", err.message);
            process.exit(1);
        }
        console.warn("[db] MongoDB connection failed (non-production):", err.message);
    }
}

// ─── Schemas ──────────────────────────────────────────────────────────────────

const userSchema = new mongoose.Schema({
    username:     { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 30 },
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    gender:       { type: String, enum: ["Male", "Female", "Unspecified"], default: "Unspecified" },
    country:      { type: String, default: "Global" },
    tier:         { type: String, enum: ["free", "premium", "vip"], default: "free" },
    isVerified:   { type: Boolean, default: false },
    otpCode:      { type: String, default: null },
    otpExpires:   { type: Date, default: null },
    createdAt:    { type: Date, default: Date.now }
});

const friendSchema = new mongoose.Schema({
    requester:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status:     { type: String, enum: ["pending", "accepted"], default: "pending" },
    createdAt:  { type: Date, default: Date.now }
});
// Prevent duplicate friend pairs
friendSchema.index({ requester: 1, recipient: 1 }, { unique: true });

const directMessageSchema = new mongoose.Schema({
    sender:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiver:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message:   { type: String, required: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now }
});
// Index for fast conversation fetch
directMessageSchema.index({ sender: 1, receiver: 1, createdAt: 1 });
directMessageSchema.index({ receiver: 1, sender: 1, createdAt: 1 });
// Fix #6: Schema-level TTL stub — the actual expireAfterSeconds is applied
// dynamically after connection (see connectDB above) so DM_TTL_DAYS can be
// changed without touching the schema definition.

const matchHistorySchema = new mongoose.Schema({
    user:            { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    partnerGender:   String,
    partnerCountry:  String,
    mode:            { type: String, enum: ["text", "voice", "video"], default: "text" },
    // Fix #7: durationSeconds is now populated on session end (not left at 0)
    durationSeconds: { type: Number, default: 0 },
    createdAt:       { type: Date, default: Date.now }
});
// Index for efficient history queries (user's recent matches)
matchHistorySchema.index({ user: 1, createdAt: -1 });

const reportSchema = new mongoose.Schema({
    reason:           { type: String, required: true, enum: ["harassment", "inappropriate", "spam", "scam", "hate", "impersonation", "other"] },
    description:      { type: String, default: "", maxlength: 500 },
    reporterSocketId: { type: String, default: "" },
    createdAt:        { type: Date, default: Date.now }
});
reportSchema.index({ createdAt: -1 });

// ─── Models ───────────────────────────────────────────────────────────────────

export const User          = mongoose.model("User",          userSchema);
export const Friend        = mongoose.model("Friend",        friendSchema);
export const DirectMessage = mongoose.model("DirectMessage", directMessageSchema);
export const MatchHistory  = mongoose.model("MatchHistory",  matchHistorySchema);
export const Report        = mongoose.model("Report",        reportSchema);
