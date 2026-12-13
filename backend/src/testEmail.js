
import "dotenv/config";
import sendEmail from "./services/email.service.js";
try {
    const result = await sendEmail(
        "sayamsayam562@gmail.com",
        "Sprintly Email Test",
        `
            <h2>Welcome to Sprintly!</h2>
            <p>Your Gmail SMTP integration is working.</p>
        `
    );

    console.log("Email sent successfully!");
    console.log(result);

} catch (error) {
    console.error("Email sending failed:", error.message);
}
