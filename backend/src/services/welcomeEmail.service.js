
import sendEmail from "./email.service.js";

const sendWelcomeEmail = async (email, name) => {
    await sendEmail(
        email,
        "Welcome to Sprintly!",
        `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
                <h2>Welcome to Sprintly, ${name}!</h2>

                <p>Your email has been successfully verified.</p>

                <p>Your Sprintly account is now active.</p>

                <p>
                    We're excited to have you on board.
                    Start collaborating with your team!
                </p>

                <p>Best regards,<br/>Team Sprintly</p>
            </div>
        `
    );
};

export default sendWelcomeEmail;
