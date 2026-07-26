import { describe, it, expect, beforeEach } from "vitest";
import { hashPassword, comparePassword, generateToken, verifyToken, AUTH_COOKIE_NAME } from "../utils/auth.js";
import {
    addToQueue, removeFromQueue, matchUsers, addUserConnection,
    removeUserConnection, getUserSocketId, getOnlineCount, getPair, endSession
} from "../utils/users.js";

// ─── Authentication Utilities ─────────────────────────────────────────────────

describe("Password hashing", () => {
    it("hashes and verifies a correct password", async () => {
        const plain = "SecretPass123!";
        const hash  = await hashPassword(plain);
        expect(hash).not.toBe(plain);
        expect(await comparePassword(plain,       hash)).toBe(true);
        expect(await comparePassword("WrongPass", hash)).toBe(false);
    });

    it("each hash is unique (salt applied)", async () => {
        const h1 = await hashPassword("SamePassword");
        const h2 = await hashPassword("SamePassword");
        expect(h1).not.toBe(h2);
    });
});

describe("JWT token lifecycle", () => {
    const mockUser = { _id: "507f1f77bcf86cd799439011", username: "TestUser", email: "test@example.com", gender: "Male", tier: "free" };

    it("generates a valid JWT and decodes it correctly", () => {
        const token   = generateToken(mockUser);
        const decoded = verifyToken(token);
        expect(decoded).not.toBeNull();
        expect(decoded.id).toBe(mockUser._id);
        expect(decoded.username).toBe(mockUser.username);
        expect(decoded.email).toBe(mockUser.email);
    });

    it("returns null for an invalid token", () => {
        expect(verifyToken("invalid.token.string")).toBeNull();
    });

    it("returns null for an empty string", () => {
        expect(verifyToken("")).toBeNull();
    });

    it("returns null for a tampered token", () => {
        const token   = generateToken(mockUser);
        const tampered = token.slice(0, -5) + "XXXXX";
        expect(verifyToken(tampered)).toBeNull();
    });
});

describe("Auth cookie configuration", () => {
    it("exports AUTH_COOKIE_NAME as a non-empty string", () => {
        expect(typeof AUTH_COOKIE_NAME).toBe("string");
        expect(AUTH_COOKIE_NAME.length).toBeGreaterThan(0);
    });
});

describe("Gmail regex validation", () => {
    const isGmailRegex = /^[a-zA-Z0-9._%+-]+@(gmail|googlemail)\.com$/i;

    it("accepts valid Gmail addresses", () => {
        expect(isGmailRegex.test("user@gmail.com")).toBe(true);
        expect(isGmailRegex.test("john.doe+1@googlemail.com")).toBe(true);
        expect(isGmailRegex.test("CAPS@GMAIL.COM")).toBe(true);
    });

    it("rejects non-Gmail addresses", () => {
        expect(isGmailRegex.test("user@yahoo.com")).toBe(false);
        expect(isGmailRegex.test("user@outlook.com")).toBe(false);
        expect(isGmailRegex.test("user@mailinator.com")).toBe(false);
        expect(isGmailRegex.test("user@tempmail.com")).toBe(false);
        expect(isGmailRegex.test("notanemail")).toBe(false);
    });
});

// ─── Matching Queue Logic ─────────────────────────────────────────────────────

describe("Mode-bucketed matching queue", () => {
    beforeEach(() => {
        // Clean up any residual sockets from previous tests
        ["s1","s2","s3","s4","s5","s6","s7","s8"].forEach(id => removeFromQueue(id));
    });

    it("matches two text-mode users", () => {
        addToQueue("s1", "Alice", "Female", "text", "Any", "Any");
        addToQueue("s2", "Bob",   "Male",   "text", "Any", "Any");
        const match = matchUsers();
        expect(match).not.toBeNull();
        expect(match.mode).toBe("text");
        expect([match.user1.id, match.user2.id]).toContain("s1");
        expect([match.user1.id, match.user2.id]).toContain("s2");
    });

    it("does NOT match users in different modes", () => {
        addToQueue("s3", "Alice", "Female", "text",  "Any", "Any");
        addToQueue("s4", "Bob",   "Male",   "video", "Any", "Any");
        expect(matchUsers()).toBeNull();
        removeFromQueue("s3");
        removeFromQueue("s4");
    });

    it("respects gender preference — rejects incompatible pair", () => {
        addToQueue("s5", "Alice", "Female", "voice", "Male",   "Any");
        addToQueue("s6", "Bob",   "Male",   "voice", "Female", "Any");
        // Alice wants Male ✓, Bob wants Female ✓ — should match
        const match = matchUsers();
        expect(match).not.toBeNull();
    });

    it("respects gender preference — does not match if preference unmet", () => {
        addToQueue("s7", "Alice", "Female", "voice", "Male", "Any");
        addToQueue("s8", "Carol", "Female", "voice", "Any",  "Any");
        // Alice wants Male, Carol is Female — should NOT match
        expect(matchUsers()).toBeNull();
        removeFromQueue("s7");
        removeFromQueue("s8");
    });

    it("sanitises invalid mode to 'text'", () => {
        addToQueue("s1", "Alice", "Female", "invalid_mode", "Any", "Any");
        addToQueue("s2", "Bob",   "Male",   "text",         "Any", "Any");
        const match = matchUsers();
        expect(match).not.toBeNull();
        expect(match.mode).toBe("text");
    });
});

// ─── User Connection Registry ─────────────────────────────────────────────────

describe("User connection & DM socket registry", () => {
    beforeEach(() => {
        removeUserConnection("socket-a");
        removeUserConnection("socket-b");
    });

    it("registers a user connection and looks up socketId by userId", () => {
        addUserConnection("socket-a", "Alice", "Female", "userId-1");
        expect(getUserSocketId("userId-1")).toBe("socket-a");
    });

    it("removes userId mapping on disconnect", () => {
        addUserConnection("socket-b", "Bob", "Male", "userId-2");
        removeUserConnection("socket-b");
        expect(getUserSocketId("userId-2")).toBeNull();
    });

    it("returns null for unknown userId", () => {
        expect(getUserSocketId("nonexistent-user")).toBeNull();
    });

    it("online count reflects active connections", () => {
        const before = getOnlineCount();
        addUserConnection("socket-a", "Alice", "Female", null);
        expect(getOnlineCount()).toBe(before + 1);
        removeUserConnection("socket-a");
        expect(getOnlineCount()).toBe(before);
    });
});

// ─── Session (Pair) Management ────────────────────────────────────────────────

describe("Active pair / session management", () => {
    it("getPair returns null for unmatched socket", () => {
        expect(getPair("no-such-socket")).toBeNull();
    });

    it("endSession returns null for unmatched socket", () => {
        expect(endSession("no-such-socket")).toBeNull();
    });

    it("endSession clears both sides of a matched pair", () => {
        addToQueue("sa", "Alice", "Female", "text", "Any", "Any");
        addToQueue("sb", "Bob",   "Male",   "text", "Any", "Any");
        const match = matchUsers();
        expect(match).not.toBeNull();

        const [id1, id2] = [match.user1.id, match.user2.id];
        expect(getPair(id1)).not.toBeNull();
        expect(getPair(id2)).not.toBeNull();

        endSession(id1);
        expect(getPair(id1)).toBeNull();
        expect(getPair(id2)).toBeNull();
    });
});
