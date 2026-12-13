import bcrypt from "bcrypt";
import crypto from "node:crypto";

import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";
import { generateOTP, hashOTP, verifyOTP } from "../utils/otp.utils.js";
import {
    REFRESH_TOKEN_TTL_MS,
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    verifyRefreshToken,
} from "../utils/token.utils.js";
import { sendOtpEmail, sendWelcomeEmail } from "./email.service.js";

/**
 * Everything about authentication lives here:
 * register, email verification, login, token refresh and logout.
 *
 * Inputs are expected to be validated and normalised (trimmed, lower-cased
 * email) by the zod schemas in validators/auth.validator.js.
 */

const BCRYPT_ROUNDS = 12;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

// Compared against when the email isn't registered, so login takes the same
// time either way and can't be used to discover which emails have accounts.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

const toPublicUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
});

/* -------------------------------------------------------------------------- */
/*  Internal helpers                                                          */
/* -------------------------------------------------------------------------- */

// Creates an access/refresh token pair and stores the refresh token's hash.
// `db` lets refreshSession run this inside its transaction.
const issueSession = async (userId, db = Prisma) => {
    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken(userId);

    await db.refreshToken.create({
        data: {
            userId,
            tokenHash: hashRefreshToken(refreshToken),
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        },
    });

    return { accessToken, refreshToken };
};

const revokeAllSessions = (userId) =>
    Prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
    });

// Replaces any previous code with a fresh one and emails it.
const sendVerificationOTP = async (user) => {
    const otp = generateOTP();
    const otpHash = await hashOTP(otp);

    await Prisma.$transaction([
        Prisma.emailVerificationOTP.deleteMany({ where: { userId: user.id } }),
        Prisma.emailVerificationOTP.create({
            data: {
                userId: user.id,
                otpHash,
                expiresAt: new Date(Date.now() + OTP_TTL_MS),
            },
        }),
    ]);

    try {
        await sendOtpEmail(user.email, otp);
    } catch (error) {
        // The code never reached the user, so don't make them wait out the
        // resend cooldown for it.
        await Prisma.emailVerificationOTP
            .deleteMany({ where: { userId: user.id } })
            .catch(() => {});
        throw error;
    }
};

// Same as above, but silently does nothing if a code was sent very recently.
// Callers return the same response either way so the cooldown can't be used
// to probe which emails exist.
const sendVerificationOTPIfAllowed = async (user) => {
    const latest = await Prisma.emailVerificationOTP.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
    });

    if (latest && Date.now() - latest.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
        return;
    }

    await sendVerificationOTP(user);
};

/* -------------------------------------------------------------------------- */
/*  Register / verify email                                                   */
/* -------------------------------------------------------------------------- */

export const registerUser = async ({ name, email }) => {
    const existing = await Prisma.user.findUnique({
        where: { email },
        select: { id: true, emailVerified: true },
    });

    if (existing?.emailVerified) {
        throw new AppError("An account with this email already exists. Please log in.", 409);
    }

    if (existing) {
        // Do not change credentials until the user proves inbox ownership.
        const user = await Prisma.user.findUnique({
            where: { id: existing.id },
            select: { id: true, name: true, email: true },
        });
        await sendVerificationOTPIfAllowed(user);
        return { requiresEmailVerification: true };
    }

    // Do not persist attacker-selected credentials before email verification.
    const placeholderPassword = await bcrypt.hash(
        crypto.randomBytes(32).toString("hex"),
        BCRYPT_ROUNDS
    );

    let user;
    try {
        user = await Prisma.user.create({
            data: {
                name: "Pending Sprintly user",
                email,
                password: placeholderPassword,
            },
            select: { id: true, name: true, email: true },
        });
    } catch (error) {
        if (error.code === "P2002") {
            const concurrentUser = await Prisma.user.findUnique({
                where: { email },
                select: { id: true, name: true, email: true, emailVerified: true },
            });
            if (concurrentUser?.emailVerified) {
                throw new AppError("An account with this email already exists. Please log in.", 409);
            }
            if (concurrentUser) {
                await sendVerificationOTPIfAllowed(concurrentUser);
                return { requiresEmailVerification: true };
            }
        }
        throw error;
    }

    await sendVerificationOTP(user);
    return { requiresEmailVerification: true };
};

export const verifyEmailOTP = async ({ email, otp, name, password }) => {
    const user = await Prisma.user.findUnique({
        where: { email },
        select: { id: true, name: true, email: true, emailVerified: true },
    });

    if (!user) {
        throw new AppError("Invalid or expired verification code.", 400);
    }

    if (user.emailVerified) {
        throw new AppError("Email is already verified. Please log in.", 409);
    }

    const now = new Date();

    const record = await Prisma.emailVerificationOTP.findFirst({
        where: { userId: user.id, verifiedAt: null },
        orderBy: { createdAt: "desc" },
    });

    if (!record || record.expiresAt <= now) {
        throw new AppError("Invalid or expired verification code.", 400);
    }

    // Use up one attempt BEFORE checking the code. Counting afterwards lets
    // many parallel requests all pass the limit while the slow bcrypt compare
    // runs, which would allow far more than OTP_MAX_ATTEMPTS guesses.
    const reserved = await Prisma.emailVerificationOTP.updateMany({
        where: {
            id: record.id,
            verifiedAt: null,
            expiresAt: { gt: now },
            attempts: { lt: OTP_MAX_ATTEMPTS },
        },
        data: { attempts: { increment: 1 } },
    });

    if (reserved.count !== 1) {
        throw new AppError("Too many incorrect attempts. Please request a new code.", 429);
    }

    if (!(await verifyOTP(otp, record.otpHash))) {
        throw new AppError("Invalid or expired verification code.", 400);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    await Prisma.$transaction(async (tx) => {
        // Only one request can flip verifiedAt, so a code can't be used twice.
        const used = await tx.emailVerificationOTP.updateMany({
            where: { id: record.id, verifiedAt: null },
            data: { verifiedAt: now },
        });

        if (used.count !== 1) {
            throw new AppError("Invalid or expired verification code.", 400);
        }

        await tx.user.update({
            where: { id: user.id },
            data: {
                name,
                password: passwordHash,
                emailVerified: true,
                emailVerifiedAt: now,
            },
        });
    });

    // Don't make the user wait for (or fail because of) the welcome email.
    sendWelcomeEmail(user.email, user.name).catch((error) => {
        console.error("Welcome email delivery failed:", error.message);
    });

    const session = await issueSession(user.id);

    return { user: toPublicUser(user), ...session };
};

export const resendOTP = async ({ email }) => {
    const user = await Prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, emailVerified: true },
    });

    if (user && !user.emailVerified) {
        await sendVerificationOTPIfAllowed(user);
    }

    // Same answer whether or not the account exists or the cooldown applied.
    return {
        message:
            "If this email has an unverified account, a verification code has been sent.",
    };
};

/* -------------------------------------------------------------------------- */
/*  Login / refresh / logout                                                  */
/* -------------------------------------------------------------------------- */

export const loginUser = async ({ email, password }) => {
    const user = await Prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            name: true,
            email: true,
            password: true,
            emailVerified: true,
        },
    });

    // Always run bcrypt (see DUMMY_PASSWORD_HASH).
    const passwordMatches = await bcrypt.compare(
        password,
        user?.password ?? DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordMatches) {
        throw new AppError("Invalid email or password.", 401);
    }

    // Checked after the password so only the real owner learns the account is
    // unverified.
    if (!user.emailVerified) {
        throw new AppError("Please verify your email before logging in.", 403);
    }

    const session = await issueSession(user.id);

    return { user: toPublicUser(user), ...session };
};

// Refresh-token rotation: every refresh token works exactly once. Using it
// returns a brand-new pair. If an already-used token shows up again, it was
// probably stolen, so every session for that user is revoked.
export const refreshSession = async (refreshToken) => {
    if (!refreshToken) {
        throw new AppError("Refresh token missing.", 401);
    }

    const { sub: userId } = verifyRefreshToken(refreshToken);
    const stored = await Prisma.refreshToken.findUnique({
        where: { tokenHash: hashRefreshToken(refreshToken) },
    });

    if (
        !stored ||
        stored.userId !== userId ||
        stored.revokedAt ||
        stored.expiresAt <= new Date()
    ) {
        throw new AppError("Invalid or expired refresh token.", 401);
    }

    // Keep the same refresh session; issue only a new access token.
    return { accessToken: generateAccessToken(userId) };
};

// Idempotent: logging out with an unknown or already-revoked token is fine.
export const logoutUser = async (refreshToken) => {
    if (!refreshToken) return;

    await Prisma.refreshToken.updateMany({
        where: { tokenHash: hashRefreshToken(refreshToken), revokedAt: null },
        data: { revokedAt: new Date() },
    });
};
