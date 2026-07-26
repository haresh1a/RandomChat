import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET === "randomconnect_secret_key_2026")) {
    console.error("FATAL SECURITY ERROR: JWT_SECRET must be explicitly configured in environment variables for production!");
}

const JWT_SECRET = process.env.JWT_SECRET || "randomconnect_secret_key_2026";

export async function hashPassword(password) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
}

export async function comparePassword(password, hash) {
    return bcrypt.compare(password, hash);
}

export function generateToken(user) {
    return jwt.sign(
        {
            id: user._id,
            username: user.username,
            email: user.email,
            gender: user.gender,
            tier: user.tier
        },
        JWT_SECRET,
        { expiresIn: "30d" }
    );
}

export function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (err) {
        return null;
    }
}
