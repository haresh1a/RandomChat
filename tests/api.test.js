/**
 * Integration tests for REST API endpoints.
 * Uses vitest + supertest — mocks DB and email to avoid live connections.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { hashPassword, generateToken } from "../utils/auth.js";

// ── Mock all DB models before any import resolves ──────────────────────────────
vi.mock("../utils/db.js", () => {
    const fakeUser = {
        _id:          "000000000000000000000001",
        username:     "testuser",
        email:        "test@gmail.com",
        passwordHash: "",
        gender:       "Male",
        tier:         "free",
        isVerified:   true,
        otpCode:      null,
        otpExpires:   null,
        save:         vi.fn().mockResolvedValue(true)
    };

    return {
        connectDB:     vi.fn().mockResolvedValue(undefined),
        User: {
            findOne:  vi.fn(),
            findById: vi.fn(),
            create:   vi.fn()
        },
        Friend:        { find: vi.fn(), findOne: vi.fn(), create: vi.fn(), findOneAndUpdate: vi.fn(), findOneAndDelete: vi.fn() },
        DirectMessage: { find: vi.fn(), create: vi.fn() },
        MatchHistory:  { find: vi.fn(), create: vi.fn() },
        Report:        { create: vi.fn() },
        _fakeUser: fakeUser
    };
});

vi.mock("../utils/email.js", () => ({
    sendOTPEmail: vi.fn().mockResolvedValue({ success: true, mode: "test" })
}));

// Import after mocks are registered
import request from "supertest";
import Express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import authRoutes from "../routes/auth.js";
import apiRoutes  from "../routes/api.js";
import reportRoutes from "../routes/report.js";
import { User, Friend, MatchHistory, Report, _fakeUser } from "../utils/db.js";
import { sendOTPEmail } from "../utils/email.js";

// ─── Build a minimal test app (no listen) ─────────────────────────────────────

function buildApp() {
    const app = Express();
    app.use(helmet({ contentSecurityPolicy: false }));
    app.use(Express.json());
    app.use(cookieParser());
    app.get("/health", (req, res) => res.json({ status: "ok" }));
    app.use("/api/auth",   authRoutes);
    app.use("/api/report", reportRoutes);
    app.use("/api",        apiRoutes);
    return app;
}

// ─── /health ─────────────────────────────────────────────────────────────────

describe("GET /health", () => {
    it("returns 200 with status ok", async () => {
        const res = await request(buildApp()).get("/health");
        expect(res.status).toBe(200);
        expect(res.body.status).toBe("ok");
    });
});

// ─── POST /api/auth/register ──────────────────────────────────────────────────

describe("POST /api/auth/register", () => {
    beforeEach(() => vi.clearAllMocks());

    it("rejects missing fields", async () => {
        const res = await request(buildApp()).post("/api/auth/register").send({});
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/required/i);
    });

    it("rejects short username (< 3 chars)", async () => {
        const res = await request(buildApp()).post("/api/auth/register")
            .send({ username: "ab", email: "x@gmail.com", password: "password123" });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/username/i);
    });

    it("rejects password shorter than 8 chars", async () => {
        const res = await request(buildApp()).post("/api/auth/register")
            .send({ username: "validuser", email: "x@gmail.com", password: "short" });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/password/i);
    });

    it("rejects non-Gmail email", async () => {
        const res = await request(buildApp()).post("/api/auth/register")
            .send({ username: "validuser", email: "user@yahoo.com", password: "password123" });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/gmail/i);
    });

    it("registers a new user and sends OTP", async () => {
        User.findOne.mockResolvedValue(null);
        User.create.mockResolvedValue({ _id: "1" });

        const res = await request(buildApp()).post("/api/auth/register")
            .send({ username: "newuser", email: "new@gmail.com", password: "password123" });

        expect(res.status).toBe(200);
        expect(res.body.requiresVerification).toBe(true);
        expect(sendOTPEmail).toHaveBeenCalledOnce();
    });

    it("returns 400 for already-registered verified email", async () => {
        User.findOne.mockResolvedValue({ ...(_fakeUser), isVerified: true });

        const res = await request(buildApp()).post("/api/auth/register")
            .send({ username: "newuser", email: "test@gmail.com", password: "password123" });

        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/already registered/i);
    });
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

describe("POST /api/auth/login", () => {
    beforeEach(() => vi.clearAllMocks());

    it("rejects missing credentials", async () => {
        const res = await request(buildApp()).post("/api/auth/login").send({});
        expect(res.status).toBe(400);
    });

    it("rejects wrong password with generic message", async () => {
        const hash = await hashPassword("correctpass");
        User.findOne.mockResolvedValue({ ..._fakeUser, passwordHash: hash, isVerified: true });

        const res = await request(buildApp()).post("/api/auth/login")
            .send({ email: "test@gmail.com", password: "wrongpass" });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe("Invalid email or password.");
    });

    it("issues auth_token cookie on successful login", async () => {
        const hash = await hashPassword("correct123");
        User.findOne.mockResolvedValue({ ..._fakeUser, passwordHash: hash, isVerified: true });

        const res = await request(buildApp()).post("/api/auth/login")
            .send({ email: "test@gmail.com", password: "correct123" });

        expect(res.status).toBe(200);
        expect(res.headers["set-cookie"]).toBeDefined();
        expect(res.headers["set-cookie"][0]).toMatch(/auth_token/);
        expect(res.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
    });

    it("returns 403 for unverified account", async () => {
        const hash = await hashPassword("pass1234");
        User.findOne.mockResolvedValue({ ..._fakeUser, passwordHash: hash, isVerified: false });

        const res = await request(buildApp()).post("/api/auth/login")
            .send({ email: "test@gmail.com", password: "pass1234" });

        expect(res.status).toBe(403);
        expect(res.body.requiresVerification).toBe(true);
    });
});

// ─── POST /api/auth/verify-otp ────────────────────────────────────────────────

describe("POST /api/auth/verify-otp", () => {
    beforeEach(() => vi.clearAllMocks());

    it("rejects non-6-digit OTP", async () => {
        const res = await request(buildApp()).post("/api/auth/verify-otp")
            .send({ email: "test@gmail.com", otpCode: "abc" });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/6 digit/i);
    });

    it("rejects expired OTP", async () => {
        User.findOne.mockResolvedValue({
            ..._fakeUser,
            isVerified:  false,
            otpCode:     "123456",
            otpExpires:  new Date(Date.now() - 1000) // already expired
        });

        const res = await request(buildApp()).post("/api/auth/verify-otp")
            .send({ email: "test@gmail.com", otpCode: "123456" });

        expect(res.status).toBe(400);
    });

    it("verifies valid OTP and sets httpOnly cookie", async () => {
        const mockSave = vi.fn().mockResolvedValue(true);
        // Fix #3: OTP is now stored as a bcrypt hash — pre-hash the plain code for the mock
        const hashedOtp = await hashPassword("654321");
        User.findOne.mockResolvedValue({
            ..._fakeUser,
            isVerified:  false,
            otpCode:     hashedOtp,
            otpExpires:  new Date(Date.now() + 60000),
            save:        mockSave
        });

        const res = await request(buildApp()).post("/api/auth/verify-otp")
            .send({ email: "test@gmail.com", otpCode: "654321" });

        expect(res.status).toBe(200);
        expect(mockSave).toHaveBeenCalled();
        const cookie = res.headers["set-cookie"]?.[0] ?? "";
        expect(cookie).toMatch(/auth_token/);
        expect(cookie).toMatch(/HttpOnly/i);
    });
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────

describe("GET /api/auth/me", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 401 without cookie", async () => {
        const res = await request(buildApp()).get("/api/auth/me");
        expect(res.status).toBe(401);
    });

    it("returns user info with valid cookie", async () => {
        User.findById.mockReturnValue({
            select: vi.fn().mockResolvedValue({ ..._fakeUser })
        });

        const token = generateToken(_fakeUser);
        const res = await request(buildApp())
            .get("/api/auth/me")
            .set("Cookie", `auth_token=${token}`);

        expect(res.status).toBe(200);
        expect(res.body.user).toBeDefined();
    });
});

// ─── POST /api/auth/logout ────────────────────────────────────────────────────

describe("POST /api/auth/logout", () => {
    it("clears auth_token cookie", async () => {
        const res = await request(buildApp()).post("/api/auth/logout");
        expect(res.status).toBe(200);
        const cookie = res.headers["set-cookie"]?.[0] ?? "";
        // Cookie should be expired/cleared
        expect(cookie).toMatch(/auth_token/);
    });
});

// ─── GET /api/friends ─────────────────────────────────────────────────────────

describe("GET /api/friends", () => {
    it("returns 401 without auth cookie", async () => {
        const res = await request(buildApp()).get("/api/friends");
        expect(res.status).toBe(401);
    });

    it("returns friends list for authenticated user", async () => {
        Friend.find.mockReturnValue({
            populate: vi.fn().mockResolvedValue([])
        });
        const token = generateToken(_fakeUser);
        const res = await request(buildApp())
            .get("/api/friends")
            .set("Cookie", `auth_token=${token}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.friends)).toBe(true);
    });
});

// ─── GET /api/user/history ────────────────────────────────────────────────────

describe("GET /api/user/history", () => {
    it("returns 401 without auth cookie", async () => {
        const res = await request(buildApp()).get("/api/user/history");
        expect(res.status).toBe(401);
    });

    it("returns history array for authenticated user", async () => {
        MatchHistory.find.mockReturnValue({
            sort:  vi.fn().mockReturnThis(),
            limit: vi.fn().mockResolvedValue([])
        });
        const token = generateToken(_fakeUser);
        const res = await request(buildApp())
            .get("/api/user/history")
            .set("Cookie", `auth_token=${token}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.history)).toBe(true);
    });
});

// ─── POST /api/report ─────────────────────────────────────────────────────────

describe("POST /api/report", () => {
    it("rejects invalid or missing reason", async () => {
        const res = await request(buildApp())
            .post("/api/report")
            .send({ reason: "fake_reason", description: "testing" });
        expect(res.status).toBe(400);
    });

    it("accepts valid report submission", async () => {
        Report.create.mockResolvedValue({ _id: "report123" });
        const res = await request(buildApp())
            .post("/api/report")
            .send({ reason: "harassment", description: "Bad conduct" });
        expect(res.status).toBe(200);
        expect(res.body.message).toContain("Report submitted");
        expect(Report.create).toHaveBeenCalledWith(expect.objectContaining({
            reason: "harassment",
            description: "Bad conduct"
        }));
    });
});

// ─── Canonical Domain & HTTPS 301 Redirect Middleware ────────────────────────

describe("Canonical Domain & HTTPS 301 Redirection", () => {
    function buildRedirectApp() {
        const app = Express();
        app.use((req, res, next) => {
            const rawHost = (req.headers["x-forwarded-host"] || req.headers.host || "").split(":")[0].toLowerCase();
            const isLocal = rawHost === "localhost" || rawHost === "127.0.0.1" || rawHost.endsWith(".local");

            if (!isLocal && rawHost) {
                const isWww = rawHost.startsWith("www.");
                const proto = req.headers["x-forwarded-proto"] || req.protocol;
                const isHttp = proto === "http" || (!req.secure && !req.headers["x-forwarded-proto"] && !req.headers["x-arr-ssl"]);

                if (isWww || isHttp) {
                    const canonicalHost = isWww ? rawHost.replace(/^www\./i, "") : rawHost;
                    const targetUrl = `https://${canonicalHost}${req.originalUrl || req.url || ""}`;
                    res.setHeader("Cache-Control", "public, max-age=31536000");
                    return res.redirect(301, targetUrl);
                }
            }
            next();
        });
        app.get("/test", (req, res) => res.send("ok"));
        return app;
    }

    it("redirects www subdomain to non-www canonical domain with 301", async () => {
        const res = await request(buildRedirectApp())
            .get("/test?query=1")
            .set("Host", "www.random-chat.me")
            .set("x-forwarded-proto", "https");

        expect(res.status).toBe(301);
        expect(res.header.location).toBe("https://random-chat.me/test?query=1");
    });

    it("redirects http to https with 301", async () => {
        const res = await request(buildRedirectApp())
            .get("/test")
            .set("Host", "random-chat.me")
            .set("x-forwarded-proto", "http");

        expect(res.status).toBe(301);
        expect(res.header.location).toBe("https://random-chat.me/test");
    });

    it("passes through valid https non-www request without redirect", async () => {
        const res = await request(buildRedirectApp())
            .get("/test")
            .set("Host", "random-chat.me")
            .set("x-forwarded-proto", "https");

        expect(res.status).toBe(200);
        expect(res.text).toBe("ok");
    });

    it("bypasses redirects on localhost during development", async () => {
        const res = await request(buildRedirectApp())
            .get("/test")
            .set("Host", "localhost:3000")
            .set("x-forwarded-proto", "http");

        expect(res.status).toBe(200);
        expect(res.text).toBe("ok");
    });
});

