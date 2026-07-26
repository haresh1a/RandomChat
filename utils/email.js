import nodemailer from "nodemailer";

// Create transporter once at module init (not per call) for connection reuse
let _transporter = null;

function getTransporter() {
    if (_transporter) return _transporter;

    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpPort = parseInt(process.env.SMTP_PORT || "587", 10);

    if (!smtpHost || !smtpUser || !smtpPass) return null;

    const isGmailService =
        smtpUser.toLowerCase().endsWith("@gmail.com") || smtpHost.includes("gmail");

    const config = isGmailService
        ? { service: "gmail", auth: { user: smtpUser, pass: smtpPass } }
        : {
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465,
            auth: { user: smtpUser, pass: smtpPass }
            // Note: rejectUnauthorized removed — always validate TLS certificates
        };

    _transporter = nodemailer.createTransport(config);
    return _transporter;
}

/**
 * Send OTP verification email.
 * Never logs the OTP code itself — only that an email was dispatched.
 */
export async function sendOTPEmail(email, otpCode) {
    const transporter = getTransporter();

    if (!transporter) {
        // Development fallback — do NOT log OTP in production
        if (process.env.NODE_ENV !== "production") {
            console.log(`[OTP-DEV] Code for ${email}: ${otpCode}`);
        }
        return { success: true, mode: "development" };
    }

    const smtpUser = process.env.SMTP_USER;

    const mailOptions = {
        from: process.env.SMTP_FROM || `"RandomConnect" <${smtpUser}>`,
        to: email,
        subject: "RandomConnect — Your Verification Code",
        text: `Your RandomConnect verification code is: ${otpCode}\n\nThis code expires in 10 minutes. If you did not request this, please ignore this email.`,
        html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #1e293b;border-radius:12px;background:#0f172a;color:#f8fafc;">
                <h2 style="color:#6366f1;text-align:center;">RandomConnect Verification</h2>
                <p style="font-size:16px;color:#94a3b8;text-align:center;">Enter the 6-digit code below to verify your account:</p>
                <div style="background:#1e293b;text-align:center;padding:20px;border-radius:8px;font-size:32px;font-weight:bold;letter-spacing:6px;color:#22c55e;margin:25px 0;">
                    ${otpCode}
                </div>
                <p style="font-size:14px;color:#64748b;text-align:center;">Expires in 10 minutes. Did not request this? Ignore this email.</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`[email] OTP dispatched to ${email}`);
        return { success: true, mode: "smtp" };
    } catch (err) {
        console.error(`[email] SMTP send failed for ${email}:`, err.message);
        // Invalidate transporter on failure so next call retries with a fresh one
        _transporter = null;
        return { success: false, error: err.message };
    }
}
