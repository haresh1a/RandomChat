import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { Friend, DirectMessage, MatchHistory } from "../utils/db.js";
import { getUserSocketId } from "../utils/users.js";

const router = Router();

// ─── GET /api/friends ─────────────────────────────────────────────────────────

router.get("/friends", requireAuth, async (req, res) => {
    try {
        const userId  = res.locals.user.id;
        const friends = await Friend.find({
            $or: [{ requester: userId }, { recipient: userId }],
            status: "accepted"
        }).populate("requester recipient", "username gender tier");

        const friendsList = friends.map(f => {
            const friend = f.requester._id.toString() === userId ? f.recipient : f.requester;
            return { id: friend._id, username: friend.username, gender: friend.gender, tier: friend.tier };
        });

        res.json({ friends: friendsList });
    } catch (err) {
        console.error("[api/friends]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// ─── GET /api/user/history ────────────────────────────────────────────────────

router.get("/user/history", requireAuth, async (req, res) => {
    try {
        const history = await MatchHistory.find({ user: res.locals.user.id })
            .sort({ createdAt: -1 })
            .limit(20);
        res.json({ history });
    } catch (err) {
        console.error("[api/history]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// ─── GET /api/dm/:userId — conversation history ───────────────────────────────

router.get("/dm/:userId", requireAuth, async (req, res) => {
    try {
        const myId     = res.locals.user.id;
        const theirId  = req.params.userId;

        if (myId === theirId) {
            return res.status(400).json({ error: "Cannot DM yourself." });
        }

        // Verify they are friends
        const friendship = await Friend.findOne({
            $or: [
                { requester: myId,    recipient: theirId },
                { requester: theirId, recipient: myId    }
            ],
            status: "accepted"
        });
        if (!friendship) {
            return res.status(403).json({ error: "You can only message friends." });
        }

        const messages = await DirectMessage.find({
            $or: [
                { sender: myId,    receiver: theirId },
                { sender: theirId, receiver: myId    }
            ]
        })
            .sort({ createdAt: 1 })
            .limit(50)
            .populate("sender", "username");

        res.json({ messages });
    } catch (err) {
        console.error("[api/dm]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

export { getUserSocketId }; // Re-export for sockets module
export default router;
