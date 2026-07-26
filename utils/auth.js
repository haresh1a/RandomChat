import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
const FALLBACK_SECRET = "randomconnect_secret_key_2026";
const JWT_EXPIRES_IN = "7d"; // Reduced from 30d

// Crash in production if secret is missing or default — never a silent failure
if (!JWT_SECRET || JWT_SECRET === FALLBACK_SECRET) {
    if (process.env.NODE_ENV === "production") {
        console.error("FATAL: JWT_SECRET is missing or set to the default insecure value. Exiting.");
        process.exit(1);
    }
    console.warn("[auth] WARNING: Using insecure default JWT_SECRET. Set JWT_SECRET env var.");
}

const SECRET = JWT_SECRET || FALLBACK_SECRET;

// ─── Password Helpers ─────────────────────────────────────────────────────────

export async function hashPassword(password) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
}

export async function comparePassword(password, hash) {
    return bcrypt.compare(password, hash);
}

// ─── JWT Helpers ──────────────────────────────────────────────────────────────

export function generateToken(user) {
    return jwt.sign(
        {
            id: user._id,
            username: user.username,
            email: user.email,
            gender: user.gender,
            tier: user.tier
        },
        SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );
}

export function verifyToken(token) {
    try {
        return jwt.verify(token, SECRET);
    } catch {
        return null;
    }
}

// ─── Cookie Config ────────────────────────────────────────────────────────────

export const AUTH_COOKIE_NAME = "auth_token";

export const AUTH_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
    path: "/"
};
