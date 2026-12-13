import transporter from "../config/mailer.js";

// User-supplied values (like the name) must be escaped before going into HTML.
const escapeHtml = (value) =>
    String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const sendEmail = async (to, subject, html) => {
    const info = await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        html,
    });

    return {
        messageId: info.messageId,
        accepted: info.accepted,
    };
};

export const sendOtpEmail = (to, otp) =>
    sendEmail(
        to,
        "Verify your Sprintly email",
        `
            <h2>Welcome to Sprintly!</h2>
            <p>Your email verification code is:</p>
            <h1>${otp}</h1>
            <p>This code expires in 5 minutes.</p>
        `
    );

export const sendWelcomeEmail = (to, name) =>
    sendEmail(
        to,
        "Welcome to Sprintly!",
        `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
                <h2>Welcome to Sprintly, ${escapeHtml(name)}!</h2>
                <p>Your email has been verified and your account is now active.</p>
                <p>We're excited to have you on board. Start collaborating with your team!</p>
                <p>Best regards,<br/>Team Sprintly</p>
            </div>
        `
    );

// Kept as the default export so src/testEmail.js keeps working.
export default sendEmail;
