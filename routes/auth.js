import { Router } from "express";
import { User } from "../utils/db.js";
import { hashPassword, comparePassword, generateToken, AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS } from "../utils/auth.js";
import { sendOTPEmail } from "../utils/email.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@(gmail|googlemail)\.com$/i;

function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function otpExpiry() {
    return new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
}

// ─── POST /api/auth/register ──────────────────────────────────────────────────

router.post("/register", async (req, res) => {
    try {
        const { username, email, password, gender } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: "Username, email, and password are required." });
        }
        const trimmedUsername = username.trim();
        if (trimmedUsername.length < 3 || trimmedUsername.length > 30) {
            return res.status(400).json({ error: "Username must be 3–30 characters." });
        }
        if (password.length < 8) {
            return res.status(400).json({ error: "Password must be at least 8 characters." });
        }

        const cleanEmail = email.toLowerCase().trim();
        if (!GMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({ error: "Only @gmail.com or @googlemail.com addresses are accepted." });
        }

        // Handle unverified re-registration
        const existingByEmail = await User.findOne({ email: cleanEmail });
        if (existingByEmail) {
            if (!existingByEmail.isVerified) {
                const otpPlain = generateOTP();
                existingByEmail.username     = trimmedUsername;
                existingByEmail.passwordHash = await hashPassword(password);
                existingByEmail.gender       = gender || "Unspecified";
                // Fix #3: Store bcrypt hash of OTP — never store plain codes in the DB
                existingByEmail.otpCode      = await hashPassword(otpPlain);
                existingByEmail.otpExpires   = otpExpiry();
                await existingByEmail.save();
                await sendOTPEmail(cleanEmail, otpPlain);
                return res.json({ requiresVerification: true, email: cleanEmail, message: `A new OTP has been sent to ${cleanEmail}.` });
            }
            return res.status(400).json({ error: "This email is already registered. Please sign in." });
        }

        // Unique username check
        const existingByUsername = await User.findOne({ username: trimmedUsername });
        if (existingByUsername) {
            return res.status(400).json({ error: "Username is already taken." });
        }

        const otpPlain = generateOTP();
        // Fix #3: Hash the OTP before persisting — the plain code is only ever sent via email
        const otpHash  = await hashPassword(otpPlain);

        await User.create({
            username: trimmedUsername,
            email: cleanEmail,
            passwordHash: await hashPassword(password),
            gender: gender || "Unspecified",
            isVerified: false,
            otpCode:    otpHash,
            otpExpires: otpExpiry()
        });

        await sendOTPEmail(cleanEmail, otpPlain);
        res.json({ requiresVerification: true, email: cleanEmail, message: `OTP sent to ${cleanEmail}.` });
    } catch (err) {
        console.error("[auth/register]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// ─── POST /api/auth/verify-otp ────────────────────────────────────────────────

router.post("/verify-otp", async (req, res) => {
    try {
        const { email, otpCode } = req.body;
        if (!email || !otpCode) {
            return res.status(400).json({ error: "Email and OTP code are required." });
        }
        if (!/^\d{6}$/.test(String(otpCode).trim())) {
            return res.status(400).json({ error: "OTP must be exactly 6 digits." });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user) return res.status(404).json({ error: "User not found." });

        const expired = !user.otpExpires || user.otpExpires < new Date();
        // Fix #3: Compare submitted code against the stored bcrypt hash
        const wrong   = expired || !(await comparePassword(String(otpCode).trim(), user.otpCode));
        if (expired || wrong) {
            return res.status(400).json({ error: "Invalid or expired OTP. Please request a new one." });
        }

        user.isVerified = true;
        user.otpCode    = null;
        user.otpExpires = null;
        await user.save();

        const token = generateToken(user);
        res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);
        res.json({
            message: "Account verified!",
            user: { id: user._id, username: user.username, email: user.email, gender: user.gender, tier: user.tier }
        });
    } catch (err) {
        console.error("[auth/verify-otp]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// ─── POST /api/auth/resend-otp ────────────────────────────────────────────────

router.post("/resend-otp", async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: "Email is required." });

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user)           return res.status(404).json({ error: "User not found." });
        if (user.isVerified) return res.status(400).json({ error: "Account already verified." });

        const otpPlain = generateOTP();
        // Fix #3: Store hash, send plain
        user.otpCode    = await hashPassword(otpPlain);
        user.otpExpires = otpExpiry();
        await user.save();
        await sendOTPEmail(user.email, otpPlain);

        res.json({ message: "New OTP sent to your email." });
    } catch (err) {
        console.error("[auth/resend-otp]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: "Email and password are required." });

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        // Use the same error for both "not found" and "wrong password" to prevent user enumeration
        if (!user || !(await comparePassword(password, user.passwordHash))) {
            return res.status(400).json({ error: "Invalid email or password." });
        }

        if (!user.isVerified) {
            return res.status(403).json({
                requiresVerification: true,
                email: user.email,
                error: "Account not verified. Check your email for the OTP."
            });
        }

        const token = generateToken(user);
        res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);
        res.json({ user: { id: user._id, username: user.username, email: user.email, gender: user.gender, tier: user.tier } });
    } catch (err) {
        console.error("[auth/login]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────

router.get("/me", requireAuth, async (req, res) => {
    try {
        const user = await User.findById(res.locals.user.id)
            .select("-passwordHash -otpCode -otpExpires");
        if (!user) return res.status(404).json({ error: "User not found." });
        res.json({ user });
    } catch (err) {
        console.error("[auth/me]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

// ─── POST /api/auth/logout ────────────────────────────────────────────────────

router.post("/logout", (req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
    res.json({ message: "Signed out." });
});

export default router;
