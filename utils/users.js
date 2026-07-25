// Waiting queue for random 1-on-1 pairing
const waitingQueue = [];

// Map of socketId -> { partnerId, room, username, gender, mode, userId }
const activePairs = new Map();

// Map of socketId -> { username, gender, userId } for all connected users
const connectedUsers = new Map();

export function addUserConnection(socketId, username = 'Stranger', gender = 'Unspecified', userId = null) {
    connectedUsers.set(socketId, { username, gender, userId });
}

export function removeUserConnection(socketId) {
    connectedUsers.delete(socketId);
    removeFromQueue(socketId);
}

export function addToQueue(socketId, username = 'Stranger', gender = 'Unspecified', mode = 'text', preferredGender = 'Any', preferredCountry = 'Any', userId = null) {
    // Avoid duplicate queue entry
    removeFromQueue(socketId);
    waitingQueue.push({ id: socketId, username, gender, mode, preferredGender, preferredCountry, userId });
}

export function removeFromQueue(socketId) {
    let index;
    while ((index = waitingQueue.findIndex(user => user.id === socketId)) !== -1) {
        waitingQueue.splice(index, 1);
    }
}

export function matchUsers() {
    if (waitingQueue.length < 2) {
        return null;
    }

    // Attempt to match compatible mode & gender preferences
    for (let i = 0; i < waitingQueue.length; i++) {
        const user1 = waitingQueue[i];

        for (let j = i + 1; j < waitingQueue.length; j++) {
            const user2 = waitingQueue[j];

            // Must match same mode (text with text, video with video, etc.)
            if (user1.mode !== user2.mode) continue;

            // Check preferred gender filter
            if (user1.preferredGender !== 'Any' && user1.preferredGender !== user2.gender) continue;
            if (user2.preferredGender !== 'Any' && user2.preferredGender !== user1.gender) continue;

            // Found match! Remove both from queue
            waitingQueue.splice(j, 1);
            waitingQueue.splice(i, 1);

            const room = `room_${user1.id}_${user2.id}`;

            activePairs.set(user1.id, { partnerId: user2.id, room, username: user1.username, gender: user1.gender, mode: user1.mode, userId: user1.userId });
            activePairs.set(user2.id, { partnerId: user1.id, room, username: user2.username, gender: user2.gender, mode: user2.mode, userId: user2.userId });

            return {
                room,
                user1,
                user2
            };
        }
    }

    // Fallback: if queue has 2+ users waiting > 3s in same mode, match them
    for (let i = 0; i < waitingQueue.length; i++) {
        const user1 = waitingQueue[i];
        for (let j = i + 1; j < waitingQueue.length; j++) {
            const user2 = waitingQueue[j];
            if (user1.mode === user2.mode) {
                waitingQueue.splice(j, 1);
                waitingQueue.splice(i, 1);

                const room = `room_${user1.id}_${user2.id}`;
                activePairs.set(user1.id, { partnerId: user2.id, room, username: user1.username, gender: user1.gender, mode: user1.mode, userId: user1.userId });
                activePairs.set(user2.id, { partnerId: user1.id, room, username: user2.username, gender: user2.gender, mode: user2.mode, userId: user2.userId });

                return { room, user1, user2 };
            }
        }
    }

    return null;
}

export function getPair(socketId) {
    return activePairs.get(socketId);
}

export function endSession(socketId) {
    const userPair = activePairs.get(socketId);
    if (!userPair) return null;

    const partnerId = userPair.partnerId;
    const partnerPair = activePairs.get(partnerId);

    activePairs.delete(socketId);
    if (partnerId) {
        activePairs.delete(partnerId);
    }

    return {
        room: userPair.room,
        partnerId,
        partnerUsername: partnerPair ? partnerPair.username : 'Stranger',
        partnerUserId: partnerPair ? partnerPair.userId : null
    };
}

export function getOnlineCount() {
    return connectedUsers.size;
}