import { describe, it, expect, beforeAll } from "vitest";
import { hashPassword, comparePassword, generateToken, verifyToken } from "../utils/auth.js";
import { addToQueue, removeFromQueue, matchUsers } from "../utils/users.js";

describe("Authentication Utilities", () => {
    it("should hash and verify passwords correctly", async () => {
        const plain = "SecretPass123!";
        const hash = await hashPassword(plain);
        expect(hash).not.toBe(plain);

        const isMatch = await comparePassword(plain, hash);
        expect(isMatch).toBe(true);

        const isWrong = await comparePassword("WrongPass", hash);
        expect(isWrong).toBe(false);
    });

    it("should generate and verify JWT tokens correctly", () => {
        const mockUser = {
            _id: "507f1f77bcf86cd799439011",
            username: "TestUser",
            email: "test@example.com",
            gender: "Male",
            tier: "free"
        };

        const token = generateToken(mockUser);
        expect(typeof token).toBe("string");

        const decoded = verifyToken(token);
        expect(decoded).not.toBeNull();
        expect(decoded.id).toBe(mockUser._id);
        expect(decoded.username).toBe(mockUser.username);
    });

    it("should return null for invalid JWT tokens", () => {
        const invalid = verifyToken("invalid.token.str");
        expect(invalid).toBeNull();
    });

    it("should strictly validate official @gmail.com email addresses", () => {
        const isGmailRegex = /^[a-zA-Z0-9._%+-]+@(gmail|googlemail)\.com$/i;
        
        // Valid Gmail addresses
        expect(isGmailRegex.test("user@gmail.com")).toBe(true);
        expect(isGmailRegex.test("john.doe+1@googlemail.com")).toBe(true);

        // Invalid / temporary / non-Gmail addresses
        expect(isGmailRegex.test("user@tempmail.com")).toBe(false);
        expect(isGmailRegex.test("user@mailinator.com")).toBe(false);
        expect(isGmailRegex.test("user@yahoo.com")).toBe(false);
        expect(isGmailRegex.test("user@outlook.com")).toBe(false);
    });
});

describe("Matching Queue Logic", () => {
    it("should strictly match users with identical modes", () => {
        addToQueue("socket1", "User1", "Male", "text", "Any", "Any");
        addToQueue("socket2", "User2", "Female", "text", "Any", "Any");

        const match = matchUsers();
        expect(match).not.toBeNull();
        expect(match.user1.id).toBe("socket1");
        expect(match.user2.id).toBe("socket2");
        expect(match.mode).toBe("text");
    });

    it("should not match users with conflicting modes", () => {
        addToQueue("socket3", "User3", "Male", "text", "Any", "Any");
        addToQueue("socket4", "User4", "Female", "video", "Any", "Any");

        const match = matchUsers();
        expect(match).toBeNull();

        removeFromQueue("socket3");
        removeFromQueue("socket4");
    });

    it("should respect gender preferences when configured", () => {
        addToQueue("socket5", "User5", "Male", "voice", "Female", "Any");
        addToQueue("socket6", "User6", "Male", "voice", "Any", "Any");

        // User5 wants Female, User6 is Male -> Should not match
        let match = matchUsers();
        expect(match).toBeNull();

        // Add a Female user matching mode and preference
        addToQueue("socket7", "User7", "Female", "voice", "Any", "Any");

        match = matchUsers();
        expect(match).not.toBeNull();
        expect(match.user1.id).toBe("socket5");
        expect(match.user2.id).toBe("socket7");

        removeFromQueue("socket6");
    });
});
