import "dotenv/config";
import transporter from "../config/mailer.js";

try {
    await transporter.verify();
    console.log("Gmail SMTP connection successful!");
} catch (error) {
    console.error("Gmail SMTP connection failed:", error.message);
}