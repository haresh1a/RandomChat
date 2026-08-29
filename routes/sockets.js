import * as userMethods from "../utils/users.js";
import { Friend, DirectMessage, MatchHistory } from "../utils/db.js";
import { verifyToken, AUTH_COOKIE_NAME } from "../utils/auth.js";
import messageFormat from "../utils/messages.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_CHAT_MSG_LENGTH = 1000;
const MAX_DM_MSG_LENGTH   = 2000;

// Rate limiter: max calls in window per socket
const MSG_RATE_LIMIT_MAX    = 1;   // max messages
const MSG_RATE_LIMIT_WINDOW = 300; // per 300ms (prevents flood)

// Fix #8: Friend request cooldown — 30 seconds between requests per socket
const FRIEND_REQUEST_COOLDOWN_MS = 30_000;

// ─── Per-Socket Friend Request Cooldown Tracking (Fix #8) ───────────────────
// socketId → timestamp of last friend request sent from this socket
const friendRequestCooldowns = new Map();

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Parse cookie string into key→value map */
function parseCookies(cookieStr) {
    const cookies = {};
    if (!cookieStr) return cookies;
    cookieStr.split(";").forEach(part => {
        const [k, ...v] = part.trim().split("=");
        if (k) cookies[k.trim()] = decodeURIComponent(v.join("=").trim());
    });
    return cookies;
}

/** Simple per-socket, per-event rate limiter factory */
function createRateLimiter(maxCalls, windowMs) {
    const timestamps = [];
    return function isAllowed() {
        const now = Date.now();
        while (timestamps.length && timestamps[0] <= now - windowMs) timestamps.shift();
        if (timestamps.length >= maxCalls) return false;
        timestamps.push(now);
        return true;
    };
}

/**
 * Match two users from the queue and signal them.
 * Fix #7: Now async — awaits MatchHistory creation so we can store the document
 * IDs in the activePairs map and later update durationSeconds on session end.
 */
async function attemptMatch(io) {
    let match;
    while ((match = userMethods.matchUsers())) {
        const { room, user1, user2 } = match;
        const socket1 = io.sockets.sockets.get(user1.id);
        const socket2 = io.sockets.sockets.get(user2.id);

        const isSocket1Alive = socket1 && socket1.connected;
        const isSocket2Alive = socket2 && socket2.connected;

        if (isSocket1Alive && isSocket2Alive) {
            socket1.join(room);
            socket2.join(room);

            const bothAuth = Boolean(user1.userId && user2.userId);

            socket1.emit("matched", {
                partnerName:   bothAuth ? (user2.username || "Stranger") : "Stranger",
                partnerGender: user2.gender,
                mode:          user1.mode,
                partnerUserId: bothAuth ? user2.userId : null,
                isInitiator:   true
            });
            socket2.emit("matched", {
                partnerName:   bothAuth ? (user1.username || "Stranger") : "Stranger",
                partnerGender: user1.gender,
                mode:          user2.mode,
                partnerUserId: bothAuth ? user1.userId : null,
                isInitiator:   false
            });

            // Fix #7: Persist match history and capture IDs for duration tracking
            const [result1, result2] = await Promise.allSettled([
                user1.userId
                    ? MatchHistory.create({ user: user1.userId, partnerGender: user2.gender, mode: user1.mode })
                    : Promise.resolve(null),
                user2.userId
                    ? MatchHistory.create({ user: user2.userId, partnerGender: user1.gender, mode: user2.mode })
                    : Promise.resolve(null)
            ]);

            if (result1.status === "fulfilled" && result1.value) {
                userMethods.setMatchHistoryId(user1.id, result1.value._id);
            }
            if (result2.status === "fulfilled" && result2.value) {
                userMethods.setMatchHistoryId(user2.id, result2.value._id);
            }

        } else {
            // One or both sockets disconnected just before match — re-queue only surviving connected sockets
            userMethods.endSession(user1.id);
            userMethods.endSession(user2.id);
            if (isSocket1Alive) userMethods.addToQueue(user1.id, user1.username, user1.gender, user1.mode, user1.preferredGender, user1.preferredCountry, user1.userId);
            if (isSocket2Alive) userMethods.addToQueue(user2.id, user2.username, user2.gender, user2.mode, user2.preferredGender, user2.preferredCountry, user2.userId);
        }
    }
}

/** Update match duration in the database (fire-and-forget). Fix #7 */
function recordSessionDuration(session) {
    if (session?.matchHistoryId && session.durationSeconds > 0) {
        MatchHistory.findByIdAndUpdate(
            session.matchHistoryId,
            { durationSeconds: session.durationSeconds }
        ).catch((err) => console.error("[socket/duration]", err.message));
    }
}

// ─── Socket.IO Auth Middleware ────────────────────────────────────────────────

function applySocketAuthMiddleware(io) {
    io.use((socket, next) => {
        const cookies = parseCookies(socket.handshake.headers.cookie || "");
        const token   = cookies[AUTH_COOKIE_NAME];
        if (token) {
            const decoded = verifyToken(token);
            if (decoded) socket.data.user = decoded;
        }
        next(); // Always allow — guests are valid too
    });
}

// ─── Main Handler Registration ────────────────────────────────────────────────

export function registerSocketHandlers(io) {
    applySocketAuthMiddleware(io);

    io.on("connection", (socket) => {
        const authUser = socket.data.user ?? null;

        userMethods.addUserConnection(
            socket.id,
            authUser?.username ?? "Stranger",
            authUser?.gender   ?? "Unspecified",
            authUser?.id       ?? null
        );
        io.emit("online-count", userMethods.getOnlineCount());

        // Per-socket rate limiter for chat messages
        const chatRateLimit = createRateLimiter(MSG_RATE_LIMIT_MAX, MSG_RATE_LIMIT_WINDOW);

        // ── find-partner ────────────────────────────────────────────────────

        socket.on("find-partner", ({ gender, mode, preferredGender, preferredCountry } = {}) => {
            const user = socket.data.user;
            const name       = user?.username ?? "Stranger";
            const userGender = user?.gender   ?? gender ?? "Unspecified";
            const userId     = user?.id        ?? null;

            // Register with updated info (in case they logged in after initial connect)
            userMethods.addUserConnection(socket.id, name, userGender, userId);

            // End previous session if any
            const session = userMethods.endSession(socket.id);
            if (session?.partnerId) io.to(session.partnerId).emit("partner-left");
            recordSessionDuration(session); // Fix #7

            userMethods.addToQueue(socket.id, name, userGender, mode, preferredGender, preferredCountry, userId);
            socket.emit("waiting");
            attemptMatch(io).catch((err) => console.error("[socket/match]", err.message));
        });

        // ── next-partner ─────────────────────────────────────────────────────

        socket.on("next-partner", ({ gender, mode, preferredGender, preferredCountry } = {}) => {
            const session = userMethods.endSession(socket.id);
            if (session?.partnerId) io.to(session.partnerId).emit("partner-left");
            recordSessionDuration(session); // Fix #7

            const user       = socket.data.user;
            const name       = user?.username ?? "Stranger";
            const userGender = user?.gender   ?? gender ?? "Unspecified";
            const userId     = user?.id        ?? null;

            userMethods.addToQueue(socket.id, name, userGender, mode, preferredGender, preferredCountry, userId);
            socket.emit("waiting");
            attemptMatch(io).catch((err) => console.error("[socket/match]", err.message));
        });

        // ── cancel-search ───────────────────────────────────────────────────

        socket.on("cancel-search", () => {
            userMethods.removeFromQueue(socket.id);
        });

        // ── next-partner-cancel / leave ─────────────────────────────────────

        socket.on("next-partner-cancel", () => {
            userMethods.removeFromQueue(socket.id);
            const session = userMethods.endSession(socket.id);
            if (session?.partnerId) io.to(session.partnerId).emit("partner-left");
            recordSessionDuration(session); // Fix #7
        });

        // ── chat-message ─────────────────────────────────────────────────────

        socket.on("chat-message", (msg) => {
            if (typeof msg !== "string" || msg.trim().length === 0 || msg.length > MAX_CHAT_MSG_LENGTH) return;
            if (!chatRateLimit()) return; // Drop flooded messages silently

            const pair = userMethods.getPair(socket.id);
            if (!pair) return;

            const bothAuth = Boolean(pair.userId && pair.partnerUserId);
            const senderName = bothAuth ? (pair.username || "Stranger") : "Stranger";

            const formatted = messageFormat(senderName, msg);
            if (pair.partnerId) {
                io.to(pair.partnerId).emit("chat-message", {
                    sender: senderName,
                    text:   msg,
                    time:   formatted.time
                });
            }
            socket.emit("chat-message", { sender: "You", text: msg, time: formatted.time });
        });

        // ── WebRTC Signaling ──────────────────────────────────────────────────

        socket.on("webrtc-offer", ({ offer } = {}) => {
            const pair = userMethods.getPair(socket.id);
            if (pair?.partnerId) io.to(pair.partnerId).emit("webrtc-offer", { offer });
        });

        socket.on("webrtc-answer", ({ answer } = {}) => {
            const pair = userMethods.getPair(socket.id);
            if (pair?.partnerId) io.to(pair.partnerId).emit("webrtc-answer", { answer });
        });

        socket.on("webrtc-ice-candidate", ({ candidate } = {}) => {
            const pair = userMethods.getPair(socket.id);
            if (pair?.partnerId && candidate) io.to(pair.partnerId).emit("webrtc-ice-candidate", { candidate });
        });

        socket.on("media-toggle", ({ audio, video } = {}) => {
            const pair = userMethods.getPair(socket.id);
            if (pair?.partnerId) io.to(pair.partnerId).emit("partner-media-toggle", { audio, video });
        });

        // ── Typing ────────────────────────────────────────────────────────────

        socket.on("typing", () => {
            const pair = userMethods.getPair(socket.id);
            if (pair?.partnerId) io.to(pair.partnerId).emit("partner-typing");
        });

        socket.on("stop-typing", () => {
            const pair = userMethods.getPair(socket.id);
            if (pair?.partnerId) io.to(pair.partnerId).emit("partner-stop-typing");
        });

        // ── Friend Requests ───────────────────────────────────────────────────

        socket.on("send-friend-request", async () => {
            const user = socket.data.user;
            if (!user) return; // Guests cannot send friend requests

            const pair = userMethods.getPair(socket.id);
            if (!pair?.partnerId || !pair?.partnerUserId) return;

            // Fix #8: Enforce a 30-second per-socket cooldown to prevent spam
            const now      = Date.now();
            const lastSent = friendRequestCooldowns.get(socket.id) ?? 0;
            if (now - lastSent < FRIEND_REQUEST_COOLDOWN_MS) {
                const remainingSecs = Math.ceil((FRIEND_REQUEST_COOLDOWN_MS - (now - lastSent)) / 1000);
                socket.emit("friend-request-error", {
                    error: `Please wait ${remainingSecs}s before sending another friend request.`
                });
                return;
            }
            friendRequestCooldowns.set(socket.id, now);

            try {
                const exists = await Friend.findOne({
                    $or: [
                        { requester: user.id, recipient: pair.partnerUserId },
                        { requester: pair.partnerUserId, recipient: user.id }
                    ]
                });
                if (exists) {
                    // Fix #8: Inform the sender instead of silently doing nothing
                    socket.emit("friend-request-already-sent", {
                        message: "A friend request with this user already exists."
                    });
                    return;
                }
                await Friend.create({ requester: user.id, recipient: pair.partnerUserId, status: "pending" });
                io.to(pair.partnerId).emit("friend-request-received", { fromUserId: user.id, fromUsername: user.username });
                socket.emit("friend-request-sent");
            } catch (err) {
                console.error("[socket/friend-request]", err.message);
            }
        });

        socket.on("respond-friend-request", async ({ fromUserId, accept } = {}) => {
            const user = socket.data.user;
            if (!user || !fromUserId) return;

            try {
                if (accept) {
                    await Friend.findOneAndUpdate(
                        { requester: fromUserId, recipient: user.id },
                        { status: "accepted" }
                    );
                    socket.emit("friend-request-accepted");
                } else {
                    await Friend.findOneAndDelete({ requester: fromUserId, recipient: user.id });
                    socket.emit("friend-request-declined");
                }
            } catch (err) {
                console.error("[socket/respond-friend]", err.message);
            }
        });

        // ── Direct Messages ───────────────────────────────────────────────────

        socket.on("dm-message", async ({ toUserId, text } = {}) => {
            const user = socket.data.user;
            if (!user || !toUserId) return;
            if (typeof text !== "string" || text.trim().length === 0 || text.length > MAX_DM_MSG_LENGTH) return;
            if (user.id === toUserId) return;

            try {
                // Verify friendship before allowing DM
                const friendship = await Friend.findOne({
                    $or: [
                        { requester: user.id, recipient: toUserId },
                        { requester: toUserId, recipient: user.id }
                    ],
                    status: "accepted"
                });
                if (!friendship) return;

                const dm = await DirectMessage.create({
                    sender:   user.id,
                    receiver: toUserId,
                    message:  text.trim()
                });

                const payload = {
                    id:           dm._id,
                    fromUserId:   user.id,
                    fromUsername: user.username,
                    text:         text.trim(),
                    createdAt:    dm.createdAt
                };

                // Deliver to recipient if online
                const recipientSocketId = userMethods.getUserSocketId(toUserId);
                if (recipientSocketId) {
                    io.to(recipientSocketId).emit("dm-received", payload);
                }
                // Confirm to sender
                socket.emit("dm-sent", { ...payload, toUserId });
            } catch (err) {
                console.error("[socket/dm-message]", err.message);
            }
        });

        // ── Disconnect ────────────────────────────────────────────────────────

        socket.on("disconnect", () => {
            const session = userMethods.endSession(socket.id);
            if (session?.partnerId) io.to(session.partnerId).emit("partner-left");
            recordSessionDuration(session); // Fix #7

            userMethods.removeUserConnection(socket.id);
            io.emit("online-count", userMethods.getOnlineCount());

            // Fix #8: Clean up cooldown entry on disconnect
            friendRequestCooldowns.delete(socket.id);
        });
    });
}
