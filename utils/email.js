import nodemailer from "nodemailer";

/**
 * Send OTP Verification Email to User
 * Falls back gracefully to console log if SMTP settings are not provided in environment variables.
 */
export async function sendOTPEmail(email, otpCode) {
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpPort = parseInt(process.env.SMTP_PORT || "587", 10);

    // Always print OTP code to server console as a 100% reliable backup log
    console.log("=================================================");
    console.log(`🔑 [LIVE OTP CODE] Recipient: ${email}`);
    console.log(`🔑 [OTP CODE]: ${otpCode}`);
    console.log("=================================================");

    // Development / fallback mode if SMTP is not configured
    if (!smtpHost || !smtpUser || !smtpPass) {
        return { success: true, mode: "development", otpCode };
    }

    try {
        const isGmailService = smtpUser.toLowerCase().endsWith("@gmail.com") || smtpHost.includes("gmail");
        const transportConfig = isGmailService
            ? {
                service: "gmail",
                auth: {
                    user: smtpUser,
                    pass: smtpPass
                }
            }
            : {
                host: smtpHost,
                port: smtpPort,
                secure: smtpPort === 465,
                auth: {
                    user: smtpUser,
                    pass: smtpPass
                },
                tls: {
                    rejectUnauthorized: false
                }
            };

        const transporter = nodemailer.createTransport(transportConfig);

        const mailOptions = {
            from: process.env.SMTP_FROM || `"RandomConnect Verification" <${smtpUser}>`,
            to: email,
            subject: `RandomConnect Verification Code: ${otpCode}`,
            text: `Your RandomConnect 6-digit verification code is: ${otpCode}\n\nPlease enter this code to complete your registration. This code will expire in 10 minutes.\n\nIf you did not request this verification code, please ignore this email.`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; border-radius: 12px; background-color: #0f172a; color: #f8fafc;">
                    <h2 style="color: #6366f1; text-align: center;">RandomConnect Account Verification</h2>
                    <p style="font-size: 16px; color: #94a3b8; text-align: center;">Thank you for registering on RandomConnect! Use the 6-digit OTP code below to verify your account:</p>
                    <div style="background-color: #1e293b; text-align: center; padding: 20px; border-radius: 8px; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #22c55e; margin: 25px 0;">
                        ${otpCode}
                    </div>
                    <p style="font-size: 14px; color: #64748b; text-align: center;">This code will expire in 10 minutes. If you did not request this code, please ignore this email.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        return { success: true, mode: "smtp" };
    } catch (err) {
        console.error("Failed to send OTP email via SMTP:", err.message);
        // Fallback print to console so app flow never breaks
        console.log(`🔑 [OTP FALLBACK CODE FOR ${email}]: ${otpCode}`);
        return { success: false, error: err.message, otpCode };
    }
}
