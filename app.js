import Express from "express";
import http from "http";
import dotenv from "dotenv";
import { Server } from "socket.io";
import messageFormat from "./utils/messages.js";
import * as userMethods from "./utils/users.js";

dotenv.config();

const app = Express();
const server = http.createServer(app);
const io = new Server(server);

// Trust reverse proxy (Azure, Cloudflare, InfinityFree)
app.set("trust proxy", 1);

// Automatic HTTP to HTTPS redirect for production traffic
app.use((req, res, next) => {
    if (req.headers["x-forwarded-proto"] && req.headers["x-forwarded-proto"] !== "https" && process.env.NODE_ENV === "production") {
        return res.redirect(`https://${req.headers.host}${req.url}`);
    }
    next();
});

// Static files directory
app.use(Express.static("public"));

function broadcastOnlineCount() {
    io.emit("online-count", userMethods.getOnlineCount());
}

function attemptMatch() {
    let match;
    while ((match = userMethods.matchUsers())) {
        const { room, user1, user2 } = match;
        const socket1 = io.sockets.sockets.get(user1.id);
        const socket2 = io.sockets.sockets.get(user2.id);

        if (socket1 && socket2) {
            socket1.join(room);
            socket2.join(room);

            socket1.emit("matched", { partnerName: "Stranger", partnerGender: user2.gender });
            socket2.emit("matched", { partnerName: "Stranger", partnerGender: user1.gender });
        }
    }
}

io.on("connection", (socket) => {
    userMethods.addUserConnection(socket.id, "Stranger", "Unspecified");
    broadcastOnlineCount();

    // User starts searching for a partner
    socket.on("find-partner", ({ username, gender }) => {
        const name = username && username.trim() !== "" ? username.trim() : "Stranger";
        const userGender = gender || "Unspecified";

        userMethods.addUserConnection(socket.id, name, userGender);
        
        // End previous session if any
        const session = userMethods.endSession(socket.id);
        if (session && session.room) {
            socket.to(session.room).emit("partner-left");
            socket.leave(session.room);
        }

        userMethods.addToQueue(socket.id, name, userGender);
        socket.emit("waiting");
        attemptMatch();
    });

    // Chat message from user
    socket.on("chat-message", (msg) => {
        const pair = userMethods.getPair(socket.id);
        if (pair) {
            const formatted = messageFormat("You", msg);
            if (pair.partnerId) {
                io.to(pair.partnerId).emit("chat-message", {
                    sender: "Stranger",
                    text: msg,
                    time: formatted.time
                });
            }
            // Echo to sender as You
            socket.emit("chat-message", {
                sender: "You",
                text: msg,
                time: formatted.time
            });
        }
    });

    // Guaranteed typing indicator delivery to partner
    socket.on("typing", () => {
        const pair = userMethods.getPair(socket.id);
        if (pair) {
            if (pair.partnerId) {
                io.to(pair.partnerId).emit("partner-typing");
            }
            if (pair.room) {
                socket.to(pair.room).emit("partner-typing");
            }
        }
    });

    socket.on("stop-typing", () => {
        const pair = userMethods.getPair(socket.id);
        if (pair) {
            if (pair.partnerId) {
                io.to(pair.partnerId).emit("partner-stop-typing");
            }
            if (pair.room) {
                socket.to(pair.room).emit("partner-stop-typing");
            }
        }
    });

    // User wants to disconnect/skip to next
    socket.on("next-partner", ({ gender } = {}) => {
        const session = userMethods.endSession(socket.id);
        if (session) {
            if (session.partnerId) {
                io.to(session.partnerId).emit("partner-left");
            }
            if (session.room) {
                socket.leave(session.room);
            }
        }
        
        const userGender = gender || "Unspecified";
        userMethods.addToQueue(socket.id, "Stranger", userGender);
        socket.emit("waiting");
        attemptMatch();
    });

    // Disconnect event
    socket.on("disconnect", () => {
        const session = userMethods.endSession(socket.id);
        if (session) {
            if (session.partnerId) {
                io.to(session.partnerId).emit("partner-left");
            }
        }
        userMethods.removeUserConnection(socket.id);
        broadcastOnlineCount();
    });
});

const port = parseInt(process.env.PORT || process.env.SERVER_PORT || "3000", 10);
server.listen(port, () => {
    console.log(`Server running on port ${port}!`);
});