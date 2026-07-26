import Express from "express";
import http from "http";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { Server } from "socket.io";
import messageFormat from "./utils/messages.js";
import * as userMethods from "./utils/users.js";
import { connectDB, User, Friend, DirectMessage, MatchHistory } from "./utils/db.js";
import { hashPassword, comparePassword, generateToken, verifyToken } from "./utils/auth.js";
import { sendOTPEmail } from "./utils/email.js";

dotenv.config();

const app = Express();
const server = http.createServer(app);
const io = new Server(server);

// Security Headers & Body parser
app.use(helmet({
    contentSecurityPolicy: false // Allow inline scripts for demo & FontAwesome/CDNs
}));
app.use(Express.json());

// Rate Limiter for Auth Routes
const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 15, // Limit each IP to 15 auth requests per windowMs
    message: { error: "Too many auth attempts from this IP, please try again after 15 minutes." }
});

app.use("/api/auth/register", authRateLimiter);
app.use("/api/auth/login", authRateLimiter);
app.use("/api/auth/verify-otp", authRateLimiter);
app.use("/api/auth/resend-otp", authRateLimiter);

// Trust reverse proxy (Azure, Cloudflare, InfinityFree)
app.set("trust proxy", 1);

// Connect MongoDB
connectDB();

// Automatic HTTP to HTTPS redirect for production traffic
app.use((req, res, next) => {
    if (req.headers["x-forwarded-proto"] && req.headers["x-forwarded-proto"] !== "https" && process.env.NODE_ENV === "production") {
        return res.redirect(`https://${req.headers.host}${req.url}`);
    }
    next();
});

// Static files directory
app.use(Express.static("public"));

// --- REST API ENDPOINTS ---

// Register Endpoint with OTP Generation
app.post("/api/auth/register", async (req, res) => {
    try {
        const { username, email, password, gender } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ error: "Username, email, and password are required." });
        }

        const cleanEmail = email.toLowerCase().trim();
        const isGmail = /^[a-zA-Z0-9._%+-]+@(gmail|googlemail)\.com$/i.test(cleanEmail);
        if (!isGmail) {
            return res.status(400).json({ error: "Only official @gmail.com email addresses are allowed for registration. Disposable/temporary emails are prohibited." });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters long." });
        }

        // 1. Check if email is already registered
        const existingUserByEmail = await User.findOne({ email: cleanEmail });
        if (existingUserByEmail) {
            if (!existingUserByEmail.isVerified) {
                // Unverified email account — update record and send fresh OTP to cleanEmail
                const passwordHash = await hashPassword(password);
                const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
                const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

                existingUserByEmail.username = username.trim();
                existingUserByEmail.passwordHash = passwordHash;
                existingUserByEmail.gender = gender || "Unspecified";
                existingUserByEmail.otpCode = otpCode;
                existingUserByEmail.otpExpires = otpExpires;
                await existingUserByEmail.save();

                await sendOTPEmail(cleanEmail, otpCode);

                return res.json({
                    requiresVerification: true,
                    email: cleanEmail,
                    message: `A new 6-digit OTP code has been sent to ${cleanEmail}.`
                });
            }

            return res.status(400).json({ error: "This email address is already registered. Please sign in." });
        }

        // 2. Check if username is taken
        const existingUserByUsername = await User.findOne({ username: username.trim() });
        if (existingUserByUsername) {
            return res.status(400).json({ error: "Username is already taken. Please choose a different username." });
        }

        // 3. Create new unverified user record
        const passwordHash = await hashPassword(password);
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        const user = await User.create({
            username: username.trim(),
            email: cleanEmail,
            passwordHash,
            gender: gender || "Unspecified",
            isVerified: false,
            otpCode,
            otpExpires
        });

        // Send OTP Email directly to the user's entered email
        await sendOTPEmail(cleanEmail, otpCode);

        res.json({
            requiresVerification: true,
            email: cleanEmail,
            message: `Registration successful! A 6-digit OTP code has been sent to ${cleanEmail}.`
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Verify OTP Endpoint
app.post("/api/auth/verify-otp", async (req, res) => {
    try {
        const { email, otpCode } = req.body;
        if (!email || !otpCode) {
            return res.status(400).json({ error: "Email and 6-digit OTP code are required." });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(404).json({ error: "User account not found." });
        }

        if (user.otpCode !== otpCode.trim() || !user.otpExpires || user.otpExpires < new Date()) {
            return res.status(400).json({ error: "Invalid or expired OTP code. Please click Resend OTP." });
        }

        user.isVerified = true;
        user.otpCode = null;
        user.otpExpires = null;
        await user.save();

        const token = generateToken(user);
        res.json({
            message: "Account verified successfully!",
            token,
            user: { id: user._id, username: user.username, email: user.email, gender: user.gender, tier: user.tier }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Resend OTP Endpoint
app.post("/api/auth/resend-otp", async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ error: "Email address is required." });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(404).json({ error: "User account not found." });
        }

        if (user.isVerified) {
            return res.status(400).json({ error: "Account is already verified. Please sign in." });
        }

        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        user.otpCode = otpCode;
        user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        await sendOTPEmail(user.email, otpCode);

        res.json({ message: "A new 6-digit OTP code has been sent to your email." });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login Endpoint
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required." });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) {
            return res.status(400).json({ error: "Invalid email or password." });
        }

        const isMatch = await comparePassword(password, user.passwordHash);
        if (!isMatch) {
            return res.status(400).json({ error: "Invalid email or password." });
        }

        if (!user.isVerified) {
            return res.status(403).json({
                requiresVerification: true,
                email: user.email,
                error: "Your account is not verified yet. Please enter the OTP sent to your email."
            });
        }

        const token = generateToken(user);
        res.json({ token, user: { id: user._id, username: user.username, email: user.email, gender: user.gender, tier: user.tier } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Auth Profile Endpoint
app.get("/api/auth/me", async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const token = authHeader.split(" ")[1];
        const decoded = verifyToken(token);
        if (!decoded) {
            return res.status(401).json({ error: "Invalid token" });
        }

        const user = await User.findById(decoded.id).select("-passwordHash");
        if (!user) return res.status(404).json({ error: "User not found" });

        res.json({ user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Friends List Endpoint
app.get("/api/friends", async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const token = authHeader.split(" ")[1];
        const decoded = verifyToken(token);
        if (!decoded) return res.status(401).json({ error: "Invalid token" });

        const friends = await Friend.find({
            $or: [{ requester: decoded.id }, { recipient: decoded.id }],
            status: "accepted"
        }).populate("requester recipient", "username gender tier");

        const friendsList = friends.map(f => {
            const friendObj = f.requester._id.toString() === decoded.id ? f.recipient : f.requester;
            return {
                id: friendObj._id,
                username: friendObj.username,
                gender: friendObj.gender,
                tier: friendObj.tier
            };
        });

        res.json({ friends: friendsList });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Match History Endpoint
app.get("/api/user/history", async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const token = authHeader.split(" ")[1];
        const decoded = verifyToken(token);
        if (!decoded) return res.status(401).json({ error: "Invalid token" });

        const history = await MatchHistory.find({ user: decoded.id }).sort({ createdAt: -1 }).limit(20);
        res.json({ history });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// --- REALTIME MATCHING & SOCKET HANDLERS ---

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

            // Names are ONLY visible if BOTH users are signed in; if either user is a guest, both see "Stranger"
            const bothAuthenticated = Boolean(user1.userId && user2.userId);
            const user1PartnerName = bothAuthenticated ? (user2.username || "Stranger") : "Stranger";
            const user2PartnerName = bothAuthenticated ? (user1.username || "Stranger") : "Stranger";

            socket1.emit("matched", {
                partnerName: user1PartnerName,
                partnerGender: user2.gender,
                mode: user1.mode,
                partnerUserId: bothAuthenticated ? user2.userId : null,
                isInitiator: true
            });
            socket2.emit("matched", {
                partnerName: user2PartnerName,
                partnerGender: user1.gender,
                mode: user2.mode,
                partnerUserId: bothAuthenticated ? user1.userId : null,
                isInitiator: false
            });

            // Log match history for authenticated users
            if (user1.userId) {
                MatchHistory.create({ user: user1.userId, partnerGender: user2.gender, mode: user1.mode }).catch(() => {});
            }
            if (user2.userId) {
                MatchHistory.create({ user: user2.userId, partnerGender: user1.gender, mode: user2.mode }).catch(() => {});
            }
        } else {
            // Socket disconnected prior to match signal — clean up zombie pairs & re-enqueue active socket
            userMethods.endSession(user1.id);
            userMethods.endSession(user2.id);

            if (socket1) {
                userMethods.addToQueue(user1.id, user1.username, user1.gender, user1.mode, user1.preferredGender, user1.preferredCountry, user1.userId);
            }
            if (socket2) {
                userMethods.addToQueue(user2.id, user2.username, user2.gender, user2.mode, user2.preferredGender, user2.preferredCountry, user2.userId);
            }
        }
    }
}

io.on("connection", (socket) => {
    userMethods.addUserConnection(socket.id, "Stranger", "Unspecified");
    broadcastOnlineCount();

    // User starts searching for a partner
    socket.on("find-partner", ({ username, gender, mode, preferredGender, preferredCountry, token }) => {
        let name = username && username.trim() !== "" ? username.trim() : "Stranger";
        let userGender = gender || "Unspecified";
        let userId = null;

        if (token) {
            const decoded = verifyToken(token);
            if (decoded) {
                userId = decoded.id;
                name = decoded.username;
                userGender = decoded.gender || userGender;
            }
        }

        userMethods.addUserConnection(socket.id, name, userGender, userId);
        
        // End previous session if any
        const session = userMethods.endSession(socket.id);
        if (session) {
            if (session.partnerId) {
                io.to(session.partnerId).emit("partner-left");
            }
            if (session.room) {
                socket.leave(session.room);
            }
        }

        userMethods.addToQueue(socket.id, name, userGender, mode || "text", preferredGender || "Any", preferredCountry || "Any", userId);
        socket.emit("waiting");
        attemptMatch();
    });

    // WebRTC Signaling Handlers
    socket.on("webrtc-offer", ({ offer }) => {
        const pair = userMethods.getPair(socket.id);
        if (pair && pair.partnerId) {
            io.to(pair.partnerId).emit("webrtc-offer", { offer });
        }
    });

    socket.on("webrtc-answer", ({ answer }) => {
        const pair = userMethods.getPair(socket.id);
        if (pair && pair.partnerId) {
            io.to(pair.partnerId).emit("webrtc-answer", { answer });
        }
    });

    socket.on("webrtc-ice-candidate", ({ candidate }) => {
        const pair = userMethods.getPair(socket.id);
        if (pair && pair.partnerId) {
            io.to(pair.partnerId).emit("webrtc-ice-candidate", { candidate });
        }
    });

    socket.on("media-toggle", ({ audio, video }) => {
        const pair = userMethods.getPair(socket.id);
        if (pair && pair.partnerId) {
            io.to(pair.partnerId).emit("partner-media-toggle", { audio, video });
        }
    });

    // Chat message from user
    socket.on("chat-message", (msg) => {
        const pair = userMethods.getPair(socket.id);
        if (pair) {
            const formatted = messageFormat("You", msg);
            if (pair.partnerId) {
                io.to(pair.partnerId).emit("chat-message", {
                    sender: pair.username || "Stranger",
                    text: msg,
                    time: formatted.time
                });
            }
            socket.emit("chat-message", {
                sender: "You",
                text: msg,
                time: formatted.time
            });
        }
    });

    // Friend Request Events
    socket.on("send-friend-request", async ({ token }) => {
        if (!token) return;
        const decoded = verifyToken(token);
        if (!decoded) return;

        const pair = userMethods.getPair(socket.id);
        if (pair && pair.partnerId && pair.partnerUserId) {
            try {
                const existing = await Friend.findOne({
                    $or: [
                        { requester: decoded.id, recipient: pair.partnerUserId },
                        { requester: pair.partnerUserId, recipient: decoded.id }
                    ]
                });
                if (!existing) {
                    await Friend.create({ requester: decoded.id, recipient: pair.partnerUserId, status: "pending" });
                }
                io.to(pair.partnerId).emit("friend-request-received", {
                    fromUserId: decoded.id,
                    fromUsername: decoded.username
                });
                socket.emit("friend-request-sent");
            } catch (err) {
                console.error("Friend request error:", err.message);
            }
        }
    });

    socket.on("respond-friend-request", async ({ fromUserId, accept, token }) => {
        if (!token) return;
        const decoded = verifyToken(token);
        if (!decoded) return;

        try {
            if (accept) {
                await Friend.findOneAndUpdate(
                    { requester: fromUserId, recipient: decoded.id },
                    { status: "accepted" }
                );
                socket.emit("friend-request-accepted");
            } else {
                await Friend.findOneAndDelete({ requester: fromUserId, recipient: decoded.id });
                socket.emit("friend-request-declined");
            }
        } catch (err) {
            console.error("Friend respond error:", err.message);
        }
    });

    // Typing Events
    socket.on("typing", () => {
        const pair = userMethods.getPair(socket.id);
        if (pair && pair.partnerId) {
            io.to(pair.partnerId).emit("partner-typing");
        }
    });

    socket.on("stop-typing", () => {
        const pair = userMethods.getPair(socket.id);
        if (pair && pair.partnerId) {
            io.to(pair.partnerId).emit("partner-stop-typing");
        }
    });

    // Skip to next partner
    socket.on("next-partner", ({ gender, mode, preferredGender, preferredCountry, token } = {}) => {
        const session = userMethods.endSession(socket.id);
        if (session) {
            if (session.partnerId) {
                io.to(session.partnerId).emit("partner-left");
            }
            if (session.room) {
                socket.leave(session.room);
            }
        }
        
        let userGender = gender || "Unspecified";
        let userId = null;
        let name = "Stranger";

        if (token) {
            const decoded = verifyToken(token);
            if (decoded) {
                userId = decoded.id;
                name = decoded.username;
                userGender = decoded.gender || userGender;
            }
        }

        userMethods.addToQueue(socket.id, name, userGender, mode || "text", preferredGender || "Any", preferredCountry || "Any", userId);
        socket.emit("waiting");
        attemptMatch();
    });

    // Disconnect event
    socket.on("disconnect", () => {
        const session = userMethods.endSession(socket.id);
        if (session && session.partnerId) {
            io.to(session.partnerId).emit("partner-left");
        }
        userMethods.removeUserConnection(socket.id);
        broadcastOnlineCount();
    });
});

const port = parseInt(process.env.PORT || process.env.SERVER_PORT || "3000", 10);
server.listen(port, () => {
    console.log(`Server running on port ${port}!`);
});