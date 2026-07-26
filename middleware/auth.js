import { verifyToken, AUTH_COOKIE_NAME } from "../utils/auth.js";

/**
 * Express middleware: require a valid httpOnly auth_token cookie.
 * On success, sets res.locals.user = decoded JWT payload.
 * On failure, returns 401 JSON.
 */
export function requireAuth(req, res, next) {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
        return res.status(401).json({ error: "Authentication required." });
    }
    const decoded = verifyToken(token);
    if (!decoded) {
        res.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
        return res.status(401).json({ error: "Session expired. Please sign in again." });
    }
    res.locals.user = decoded;
    next();
}
