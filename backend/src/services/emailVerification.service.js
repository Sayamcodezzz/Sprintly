
import Prisma from "../config/db.js";
import sendEmail from "./email.service.js";
import { generateOTP, hashOTP } from "../utils/otp.utils.js";

const createEmailVerification = async (userId, email) => {
    const otp = generateOTP();
    const otpHash = await hashOTP(otp);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Prisma.$transaction(async (tx) => {
        await tx.emailVerification.deleteMany({
            where: { userId },
        });

        await tx.emailVerification.create({
            data: {
                userId,
                otpHash,
                expiresAt,
            },
        });
    });

    await sendEmail(
        email,
        "Verify your Sprintly email",
        `
            <h2>Welcome to Sprintly!</h2>
            <p>Your email verification code is:</p>
            <h1>${otp}</h1>
            <p>This OTP expires in 5 minutes.</p>
        `
    );

    return { expiresAt };
};

export default createEmailVerification;
