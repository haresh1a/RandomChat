import { Router } from "express";
import { Report } from "../utils/db.js";

const router = Router();

const VALID_REASONS = new Set(["harassment", "inappropriate", "spam", "scam", "hate", "impersonation", "other"]);

// ─── POST /api/report ─────────────────────────────────────────────────────────

router.post("/", async (req, res) => {
    try {
        const { reason, description } = req.body;

        if (!reason || !VALID_REASONS.has(reason)) {
            return res.status(400).json({ error: "A valid report reason is required." });
        }

        const cleanDescription = (typeof description === "string" ? description : "").slice(0, 500).trim();

        await Report.create({
            reason,
            description:      cleanDescription,
            reporterSocketId: req.ip || ""
        });

        res.json({ message: "Report submitted. Thank you." });
    } catch (err) {
        console.error("[api/report]", err.message);
        res.status(500).json({ error: "Internal server error." });
    }
});

export default router;
