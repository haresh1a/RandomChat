import path from "path";
import { fileURLToPath } from "url";
import Express from "express";
import http from "http";
import dotenv from "dotenv";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import { Server } from "socket.io";

import { connectDB } from "./utils/db.js";
import authRoutes from "./routes/auth.js";
import apiRoutes from "./routes/api.js";
import reportRoutes from "./routes/report.js";
import { registerSocketHandlers } from "./routes/sockets.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const isDev = process.env.NODE_ENV !== "production";

// ─── App & Server Setup ───────────────────────────────────────────────────────

const app    = Express();
const server = http.createServer(app);
const io     = new Server(server, {
    cors: { origin: false } // Same-origin only — no cross-origin WebSocket access
});

// ─── Optional Redis Adapter (Fix #2) ─────────────────────────────────────────
// When REDIS_URL is set, Socket.IO uses a Redis pub/sub adapter so that room
// broadcasts (e.g. partner-left) work correctly across multiple Azure instances.
// Falls back to the default in-memory adapter when Redis is not configured.
// NOTE: The waiting-queue and activePairs state in utils/users.js remain
// in-process. True horizontal queue scaling requires a separate Redis-backed
// queue implementation (future work).

if (process.env.REDIS_URL) {
    try {
        const { createClient } = await import("redis");
        const { createAdapter } = await import("@socket.io/redis-adapter");

        const pubClient = createClient({ url: process.env.REDIS_URL });
        const subClient = pubClient.duplicate();

        pubClient.on("error", (err) => console.error("[redis/pub]", err.message));
        subClient.on("error", (err) => console.error("[redis/sub]", err.message));

        await Promise.all([pubClient.connect(), subClient.connect()]);
        io.adapter(createAdapter(pubClient, subClient));
        console.log("[socket.io] Redis adapter enabled.");
    } catch (err) {
        console.warn("[socket.io] Redis adapter failed to load — falling back to in-memory adapter:", err.message);
    }
}

// ─── Reverse Proxy & 301 Canonical Redirect ─────────────────────────────────
app.set("trust proxy", true); // Full trust for Azure App Service, Cloudflare, etc.

// Enforces single canonical origin (https://random-chat.me)
// 301 Redirects www -> non-www and HTTP -> HTTPS on all environments (excluding local dev)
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

// Enable Gzip/Brotli compression for fast TTFB and lower response times
app.use(compression());

// ─── Security Headers ─────────────────────────────────────────────────────────
// Fix #5: 'unsafe-eval' is only included in development (needed by Vite HMR).
// In production the Vite bundle uses no eval(), so it is safe to omit.

const evalDirectives = isDev ? ["'unsafe-eval'"] : [];

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc:      ["'self'"],
            scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                ...evalDirectives,
                "'wasm-unsafe-eval'",
                "https://cdn.jsdelivr.net",
                "https://cdnjs.cloudflare.com",
                "https://www.googletagmanager.com",
                "https://*.googletagmanager.com",
                "https://www.google-analytics.com",
                "https://*.google-analytics.com",
                "https://static.cloudflareinsights.com",
                "https://googleads.g.doubleclick.net",
                "https://*.doubleclick.net",
                "https://ad.doubleclick.net",
                "https://www.googleadservices.com",
                "https://*.googleadservices.com",
                "https://pagead2.googlesyndication.com",
                "https://*.googlesyndication.com",
                "https://www.google.com",
                "https://*.google.com"
            ],
            scriptSrcElem: [
                "'self'",
                "'unsafe-inline'",
                ...evalDirectives,
                "'wasm-unsafe-eval'",
                "https://cdn.jsdelivr.net",
                "https://cdnjs.cloudflare.com",
                "https://www.googletagmanager.com",
                "https://*.googletagmanager.com",
                "https://www.google-analytics.com",
                "https://*.google-analytics.com",
                "https://static.cloudflareinsights.com",
                "https://googleads.g.doubleclick.net",
                "https://*.doubleclick.net",
                "https://ad.doubleclick.net",
                "https://www.googleadservices.com",
                "https://*.googleadservices.com",
                "https://pagead2.googlesyndication.com",
                "https://*.googlesyndication.com",
                "https://www.google.com",
                "https://*.google.com"
            ],
            styleSrc:        ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net"],
            fontSrc:         ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net"],
            imgSrc:          [
                "'self'",
                "data:",
                "blob:",
                "https://cdn-icons-png.flaticon.com",
                "https://www.google.com",
                "https://*.google.com",
                "https://analytics.google.com",
                "https://www.google-analytics.com",
                "https://*.google-analytics.com",
                "https://googleads.g.doubleclick.net",
                "https://*.doubleclick.net",
                "https://ad.doubleclick.net",
                "https://www.googleadservices.com",
                "https://*.googleadservices.com",
                "https://pagead2.googlesyndication.com",
                "https://*.googlesyndication.com"
            ],
            connectSrc:      [
                "'self'",
                "wss:",
                "ws:",
                "https://cdn.jsdelivr.net",
                "https://storage.googleapis.com",
                "https://www.google.com",
                "https://*.google.com",
                "https://analytics.google.com",
                "https://www.google-analytics.com",
                "https://*.google-analytics.com",
                "https://region1.google-analytics.com",
                "https://www.googletagmanager.com",
                "https://*.googletagmanager.com",
                "https://googleads.g.doubleclick.net",
                "https://*.doubleclick.net",
                "https://ad.doubleclick.net",
                "https://www.googleadservices.com",
                "https://*.googleadservices.com",
                "https://stats.g.doubleclick.net",
                "https://static.cloudflareinsights.com"
            ],
            mediaSrc:        ["'self'", "blob:"],
            workerSrc:       ["'self'", "blob:", "https://cdn.jsdelivr.net"],
            childSrc:        ["'self'", "blob:", "https://cdn.jsdelivr.net"],
            frameSrc:        [
                "'self'",
                "https://googleads.g.doubleclick.net",
                "https://*.doubleclick.net",
                "https://pagead2.googlesyndication.com",
                "https://*.googlesyndication.com",
                "https://www.google.com",
                "https://*.google.com"
            ],
            frameAncestors:  ["'none'"],
            upgradeInsecureRequests: []
        }
    },
    // crossOriginEmbedderPolicy must be disabled for WebRTC to work
    crossOriginEmbedderPolicy: false
}));

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(Express.json({ limit: "50kb" }));   // Cap request body size
app.use(cookieParser());

// ─── Rate Limiters ────────────────────────────────────────────────────────────

const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many attempts from this IP. Please try again in 15 minutes." }
});

app.use("/api/auth/register",   authRateLimiter);
app.use("/api/auth/login",      authRateLimiter);
app.use("/api/auth/verify-otp", authRateLimiter);
app.use("/api/auth/resend-otp", authRateLimiter);

// ─── Database ─────────────────────────────────────────────────────────────────

connectDB();

// ─── Static Files ─────────────────────────────────────────────────────────────

const staticOptions = {
    maxAge: isDev ? 0 : "1d",
    setHeaders: (res, filePath) => {
        // Immutable caching for Vite-hashed assets
        if (filePath.includes(path.join("dist", "assets"))) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
        }
    }
};

app.use(Express.static(path.join(__dirname, "dist"), staticOptions));
app.use(Express.static(path.join(__dirname, "public"), staticOptions));

// ─── Health Check ─────────────────────────────────────────────────────────────

app.get("/health", (req, res) => {
    res.json({ status: "ok", uptime: Math.floor(process.uptime()) });
});

// ─── API Routes ───────────────────────────────────────────────────────────────

app.use("/api/auth", authRoutes);
app.use("/api",      apiRoutes);

const reportRateLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many reports. Please wait before submitting again." }
});
app.use("/api/report", reportRateLimiter);
app.use("/api/report", reportRoutes);

// ─── Socket.IO ────────────────────────────────────────────────────────────────

registerSocketHandlers(io);

// ─── Static Page Routes ───────────────────────────────────────────────────────

const staticPage = (filename) => (req, res) =>
    res.sendFile(path.join(__dirname, "public", filename));

app.get("/privacy", staticPage("privacy.html"));
app.get("/terms",   staticPage("terms.html"));
app.get("/faq",     staticPage("faq.html"));

// ─── SPA Route Fallback ───────────────────────────────────────────────────────

app.get("*", (req, res, next) => {
    if (req.url.startsWith("/api") || req.url.startsWith("/socket.io") || req.url === "/health") {
        return next();
    }
    // Try dist/index.html for React SPA, otherwise serve custom 404
    const distIndex = path.join(__dirname, "dist", "index.html");
    res.sendFile(distIndex, (err) => {
        if (err) {
            res.status(404).sendFile(path.join(__dirname, "public", "404.html"), (err2) => {
                if (err2) next(err2);
            });
        }
    });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
    console.error("[unhandled]", err.message);
    res.status(500).json({ error: "Internal server error." });
});

// ─── Start ────────────────────────────────────────────────────────────────────

const port = parseInt(process.env.PORT || process.env.SERVER_PORT || "3000", 10);
server.listen(port, () => {
    console.log(`[server] Running on port ${port} (${process.env.NODE_ENV || "development"})`);
});