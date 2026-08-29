// ─── Constants ────────────────────────────────────────────────────────────────

const VALID_MODES    = new Set(["text", "voice", "video"]);
const VALID_GENDERS  = new Set(["Male", "Female", "Non-binary", "Unspecified"]);
const VALID_FILTERS  = new Set(["Male", "Female", "Non-binary", "Any"]);

// ─── State ────────────────────────────────────────────────────────────────────

// Mode-bucketed queues: O(n) matching per bucket instead of O(n²) over all users
const waitingQueues = { text: [], voice: [], video: [] };

// socketId → { partnerId, room, username, gender, mode, userId,
//               partnerUserId, sessionStartedAt, matchHistoryId }
const activePairs = new Map();

// socketId → { username, gender, userId }
const connectedUsers = new Map();

// userId (string) → socketId — for targeting DMs to online authenticated users
const userSocketMap = new Map();

// ─── Connection Registry ──────────────────────────────────────────────────────

export function addUserConnection(socketId, username = "Stranger", gender = "Unspecified", userId = null) {
    connectedUsers.set(socketId, { username, gender, userId });
    if (userId) userSocketMap.set(String(userId), socketId);
}

export function removeUserConnection(socketId) {
    const user = connectedUsers.get(socketId);
    if (user?.userId) userSocketMap.delete(String(user.userId));
    connectedUsers.delete(socketId);
    removeFromQueue(socketId);
}

/** Returns the current socketId for an online authenticated user, or null */
export function getUserSocketId(userId) {
    return userId ? (userSocketMap.get(String(userId)) ?? null) : null;
}

// ─── Queue Management ─────────────────────────────────────────────────────────

export function addToQueue(socketId, username = "Stranger", gender = "Unspecified", mode = "text", preferredGender = "Any", preferredCountry = "Any", userId = null) {
    // Sanitise inputs against allowlists
    const safeMode            = VALID_MODES.has(mode)             ? mode            : "text";
    const safeGender          = VALID_GENDERS.has(gender)         ? gender          : "Unspecified";
    const safePreferredGender = VALID_FILTERS.has(preferredGender) ? preferredGender : "Any";

    removeFromQueue(socketId);
    waitingQueues[safeMode].push({
        id: socketId,
        username,
        gender: safeGender,
        mode: safeMode,
        preferredGender: safePreferredGender,
        preferredCountry: preferredCountry || "Any",
        userId,
        queuedAt: Date.now()
    });
}

export function removeFromQueue(socketId) {
    for (const queue of Object.values(waitingQueues)) {
        let idx;
        while ((idx = queue.findIndex(u => u.id === socketId)) !== -1) {
            queue.splice(idx, 1);
        }
    }
}

// ─── Matching ─────────────────────────────────────────────────────────────────

/**
 * O(n) matching: each call checks one mode bucket at a time.
 * Returns the first valid pair found, or null.
 */
export function matchUsers() {
    const now = Date.now();
    for (const [mode, queue] of Object.entries(waitingQueues)) {
        if (queue.length < 2) continue;

        for (let i = 0; i < queue.length; i++) {
            const user1 = queue[i];

            for (let j = i + 1; j < queue.length; j++) {
                const user2 = queue[j];

                if (user1.id === user2.id) continue;

                // After waiting 7+ seconds, gracefully relax filter so nobody gets stuck in queue
                const u1Relaxed = (now - (user1.queuedAt || now)) > 7000;
                const u2Relaxed = (now - (user2.queuedAt || now)) > 7000;

                // Gender preference check (bidirectional)
                const matchGender1 = u1Relaxed || user1.preferredGender === "Any" || user1.preferredGender === user2.gender;
                const matchGender2 = u2Relaxed || user2.preferredGender === "Any" || user2.preferredGender === user1.gender;

                if (!matchGender1 || !matchGender2) continue;

                // Match found — remove both from queue (higher index first to preserve lower index)
                queue.splice(j, 1);
                queue.splice(i, 1);

                const room = `room_${user1.id}_${user2.id}`;
                const sessionStartedAt = Date.now();

                activePairs.set(user1.id, {
                    partnerId: user2.id, room,
                    username: user1.username, gender: user1.gender, mode, userId: user1.userId,
                    partnerUserId: user2.userId,
                    sessionStartedAt,
                    matchHistoryId: null   // set later by setMatchHistoryId()
                });
                activePairs.set(user2.id, {
                    partnerId: user1.id, room,
                    username: user2.username, gender: user2.gender, mode, userId: user2.userId,
                    partnerUserId: user1.userId,
                    sessionStartedAt,
                    matchHistoryId: null
                });

                return { room, user1, user2, mode };
            }
        }
    }
    return null;
}

// ─── Session Management ───────────────────────────────────────────────────────

export function getPair(socketId) {
    return activePairs.get(socketId) ?? null;
}

/**
 * Store the MatchHistory document ID so it can be updated with duration
 * when the session ends.
 */
export function setMatchHistoryId(socketId, id) {
    const pair = activePairs.get(socketId);
    if (pair) pair.matchHistoryId = id;
}

/**
 * End the active session for a socket.
 * Returns session metadata including durationSeconds and matchHistoryId.
 */
export function endSession(socketId) {
    const pair = activePairs.get(socketId);
    if (!pair) return null;

    const partnerPair = activePairs.get(pair.partnerId);
    activePairs.delete(socketId);
    if (pair.partnerId) activePairs.delete(pair.partnerId);

    const durationSeconds = pair.sessionStartedAt
        ? Math.floor((Date.now() - pair.sessionStartedAt) / 1000)
        : 0;

    return {
        room: pair.room,
        partnerId: pair.partnerId,
        partnerUsername: partnerPair?.username ?? "Stranger",
        partnerUserId: partnerPair?.userId ?? null,
        durationSeconds,
        matchHistoryId: pair.matchHistoryId ?? null
    };
}

export function getOnlineCount() {
    return connectedUsers.size;
}