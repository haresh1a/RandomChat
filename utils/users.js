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
    removeFromQueue(socketId);
    const userMode = mode || 'text';
    waitingQueue.push({ id: socketId, username, gender, mode: userMode, preferredGender: preferredGender || 'Any', preferredCountry: preferredCountry || 'Any', userId });
}

export function removeFromQueue(socketId) {
    let index;
    while ((index = waitingQueue.findIndex(user => user.id === socketId)) !== -1) {
        waitingQueue.splice(index, 1);
    }
}

// STRICT MATCHING: Mode MUST match 100% (text with text, voice with voice, video with video)
export function matchUsers() {
    if (waitingQueue.length < 2) {
        return null;
    }

    for (let i = 0; i < waitingQueue.length; i++) {
        const user1 = waitingQueue[i];

        for (let j = i + 1; j < waitingQueue.length; j++) {
            const user2 = waitingQueue[j];

            // STRICT REQUIREMENT: Modes MUST match. NEVER mix modes.
            if (user1.mode !== user2.mode) continue;

            // Check preferred gender filter
            if (user1.preferredGender !== 'Any' && user1.preferredGender !== user2.gender) continue;
            if (user2.preferredGender !== 'Any' && user2.preferredGender !== user1.gender) continue;

            // Match found! Remove both from queue
            waitingQueue.splice(j, 1);
            waitingQueue.splice(i, 1);

            const room = `room_${user1.id}_${user2.id}`;
            const mode = user1.mode;

            activePairs.set(user1.id, { partnerId: user2.id, room, username: user1.username, gender: user1.gender, mode, userId: user1.userId });
            activePairs.set(user2.id, { partnerId: user1.id, room, username: user2.username, gender: user2.gender, mode, userId: user2.userId });

            return { room, user1, user2, mode };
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