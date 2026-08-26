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

/** Match two users from the queue and signal them */
function attemptMatch(io) {
    let match;
    while ((match = userMethods.matchUsers())) {
        const { room, user1, user2 } = match;
        const socket1 = io.sockets.sockets.get(user1.id);
        const socket2 = io.sockets.sockets.get(user2.id);

        if (socket1 && socket2) {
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

            // Persist match history asynchronously (fire-and-forget)
            if (user1.userId) MatchHistory.create({ user: user1.userId, partnerGender: user2.gender, mode: user1.mode }).catch(() => {});
            if (user2.userId) MatchHistory.create({ user: user2.userId, partnerGender: user1.gender, mode: user2.mode }).catch(() => {});

        } else {
            // One socket disconnected just before match — re-queue the surviving socket
            userMethods.endSession(user1.id);
            userMethods.endSession(user2.id);
            if (socket1) userMethods.addToQueue(user1.id, user1.username, user1.gender, user1.mode, user1.preferredGender, user1.preferredCountry, user1.userId);
            if (socket2) userMethods.addToQueue(user2.id, user2.username, user2.gender, user2.mode, user2.preferredGender, user2.preferredCountry, user2.userId);
        }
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

            userMethods.addToQueue(socket.id, name, userGender, mode, preferredGender, preferredCountry, userId);
            socket.emit("waiting");
            attemptMatch(io);
        });

        // ── next-partner ─────────────────────────────────────────────────────

        socket.on("next-partner", ({ gender, mode, preferredGender, preferredCountry } = {}) => {
            const session = userMethods.endSession(socket.id);
            if (session?.partnerId) io.to(session.partnerId).emit("partner-left");

            const user       = socket.data.user;
            const name       = user?.username ?? "Stranger";
            const userGender = user?.gender   ?? gender ?? "Unspecified";
            const userId     = user?.id        ?? null;

            userMethods.addToQueue(socket.id, name, userGender, mode, preferredGender, preferredCountry, userId);
            socket.emit("waiting");
            attemptMatch(io);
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
        });

        // ── chat-message ─────────────────────────────────────────────────────

        socket.on("chat-message", (msg) => {
            if (typeof msg !== "string" || msg.trim().length === 0 || msg.length > MAX_CHAT_MSG_LENGTH) return;
            if (!chatRateLimit()) return; // Drop flooded messages silently

            const pair = userMethods.getPair(socket.id);
            if (!pair) return;

            const formatted = messageFormat(pair.username || "Stranger", msg);
            if (pair.partnerId) {
                io.to(pair.partnerId).emit("chat-message", {
                    sender: pair.username || "Stranger",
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

            try {
                // upsert-style: create only if not already existing
                const exists = await Friend.findOne({
                    $or: [
                        { requester: user.id, recipient: pair.partnerUserId },
                        { requester: pair.partnerUserId, recipient: user.id }
                    ]
                });
                if (!exists) {
                    await Friend.create({ requester: user.id, recipient: pair.partnerUserId, status: "pending" });
                }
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
            userMethods.removeUserConnection(socket.id);
            io.emit("online-count", userMethods.getOnlineCount());
        });
    });
}
