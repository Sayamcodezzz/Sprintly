
import Prisma from "../config/db.js";
import sendEmail from "./email.service.js";
import { generateOTP, hashOTP } from "../utils/otp.utils.js";

const createOTP = async (userId, email) => {
    const otp = generateOTP();
    const otpHash = await hashOTP(otp);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);


    // finding if any older otp is stored in db 

    await Prisma.$transaction(async (tx) => {
        await tx.emailVerificationOTP.deleteMany({
            where: { userId },
        });


        // creaing a new otp 

        await tx.emailVerificationOTP.create({
            data: {
                userId,
                otpHash,
                expiresAt,
            },
        });
        console.log(otpHash);
    });


   // sending otp mail to user 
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

export default createOTP;
