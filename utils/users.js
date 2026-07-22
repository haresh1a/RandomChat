// Waiting queue for random 1-on-1 pairing
const waitingQueue = [];

// Map of socketId -> { partnerId, room, username, gender }
const activePairs = new Map();

// Map of socketId -> { username, gender } for all connected users
const connectedUsers = new Map();

export function addUserConnection(socketId, username = 'Stranger', gender = 'Unspecified') {
    connectedUsers.set(socketId, { username, gender });
}

export function removeUserConnection(socketId) {
    connectedUsers.delete(socketId);
    removeFromQueue(socketId);
}

export function addToQueue(socketId, username = 'Stranger', gender = 'Unspecified') {
    // Avoid duplicate queue entry
    removeFromQueue(socketId);
    waitingQueue.push({ id: socketId, username, gender });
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

    const user1 = waitingQueue.shift();
    const user2 = waitingQueue.shift();

    const room = `room_${user1.id}_${user2.id}`;

    activePairs.set(user1.id, { partnerId: user2.id, room, username: user1.username, gender: user1.gender });
    activePairs.set(user2.id, { partnerId: user1.id, room, username: user2.username, gender: user2.gender });

    return {
        room,
        user1,
        user2
    };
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
        partnerUsername: partnerPair ? partnerPair.username : 'Stranger'
    };
}

export function getOnlineCount() {
    return connectedUsers.size;
}