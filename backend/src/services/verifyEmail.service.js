
import Prisma from "../config/db.js";
import { verifyOTP } from "../utils/otp.utils.js";
import sendWelcomeEmail from "./welcomeEmail.service.js";

import {
    generateAccessToken,
    generateRefreshToken,
} from "../utils/token.utils.js";

import createRefreshTokenSession from "./refreshtoken.service.js";

const verifyEmailOTP = async (email, otp) => {
    const normalisedEmail = email.trim().toLowerCase();

    // 1. Find the user
    const user = await Prisma.user.findUnique({
        where: {
            email: normalisedEmail,
        },
        select: {
            id: true,
            name: true,
            email: true,
            emailVerified: true,
        },
    });

    if (!user) {
        const error = new Error("Invalid user or OTP");
        error.statusCode = 400;
        throw error;
    }

    // 2. Check whether email is already verified
    if (user.emailVerified) {
        const error = new Error("Email is already verified");
        error.statusCode = 409;
        throw error;
    }

    // 3. Find the latest unused OTP
    const verificationOTP = await Prisma.emailVerificationOTP.findFirst({
        where: {
            userId: user.id,
            verifiedAt: null,
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    if (!verificationOTP) {
        const error = new Error(
            "OTP not found. Please request a new OTP."
        );
        error.statusCode = 400;
        throw error;
    }

    const now = new Date();

    // 4. Check OTP expiration
    if (verificationOTP.expiresAt <= now) {
        const error = new Error(
            "OTP has expired. Please request a new OTP."
        );
        error.statusCode = 400;
        throw error;
    }

    // 5. Check maximum OTP attempts
    if (verificationOTP.attempts >= 5) {
        const error = new Error("Maximum OTP attempts exceeded.");
        error.statusCode = 429;
        throw error;
    }

    // 6. Compare submitted OTP with stored hash
    const isOtpValid = await verifyOTP(
        otp,
        verificationOTP.otpHash
    );

    // 7. Handle incorrect OTP
    if (!isOtpValid) {
        await Prisma.emailVerificationOTP.updateMany({
            where: {
                id: verificationOTP.id,
                verifiedAt: null,
                expiresAt: {
                    gt: now,
                },
                attempts: {
                    lt: 5,
                },
            },
            data: {
                attempts: {
                    increment: 1,
                },
            },
        });

        const error = new Error("Invalid OTP");
        error.statusCode = 400;
        throw error;
    }

    // 8. Verify OTP and user inside one transaction
    await Prisma.$transaction(async (tx) => {
        const result = await tx.emailVerificationOTP.updateMany({
            where: {
                id: verificationOTP.id,
                verifiedAt: null,
                expiresAt: {
                    gt: now,
                },
                attempts: {
                    lt: 5,
                },
            },
            data: {
                verifiedAt: now,
            },
        });

        if (result.count !== 1) {
            const error = new Error(
                "OTP is invalid, expired, or already used."
            );
            error.statusCode = 400;
            throw error;
        }

        await tx.user.update({
            where: {
                id: user.id,
            },
            data: {
                emailVerified: true,
                emailVerifiedAt: now,
            },
        });
    });

    // 9. Send welcome email
    try {
        await sendWelcomeEmail(user.email, user.name);
    } catch (error) {
        console.error(
            "Welcome email delivery failed:",
            error.message
        );
    }

    // 10. Generate authentication tokens
    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // 11. Store hashed refresh token in PostgreSQL
    await createRefreshTokenSession(user.id, refreshToken);

    // 12. Return verification and authentication details
    return {
        message: "Email verified successfully",
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
        accessToken,
        refreshToken,
    };
};

export default verifyEmailOTP;
