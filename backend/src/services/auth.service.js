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

// Creates a database-backed device session and its refresh-token record.
// The same token hash links both records so revocation stays synchronized.
const issueSession = async (userId, metadata = {}) => {
    const refreshToken = generateRefreshToken(userId);
    const refreshTokenHash = hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    const session = await Prisma.$transaction(async (tx) => {
        const createdSession = await tx.session.create({
            data: {
                userId,
                refreshTokenHash,
                device: metadata.device ?? "Unknown device",
                ipAddress: metadata.ipAddress ?? null,
                userAgent: metadata.userAgent ?? null,
                expiresAt,
            },
        });

        await tx.refreshToken.create({
            data: { userId, tokenHash: refreshTokenHash, expiresAt },
        });

        return createdSession;
    });

    return {
        accessToken: generateAccessToken(userId, session.id),
        refreshToken,
    };
};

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

export const verifyEmailOTP = async ({ email, otp, name, password }, sessionMetadata = {}) => {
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
            where: {
                id: record.id,
                verifiedAt: null,
                expiresAt: { gt: now },
                attempts: { lte: OTP_MAX_ATTEMPTS },
            },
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

    const verifiedUser = { ...user, name };

    // Don't make the user wait for (or fail because of) the welcome email.
    sendWelcomeEmail(verifiedUser.email, verifiedUser.name).catch((error) => {
        console.error("Welcome email delivery failed:", error.message);
    });

    const session = await issueSession(user.id, sessionMetadata);

    return { user: toPublicUser(verifiedUser), ...session };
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

export const loginUser = async ({ email, password }, sessionMetadata = {}) => {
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

    const session = await issueSession(user.id, sessionMetadata);

    return { user: toPublicUser(user), ...session };
};

// Validate both records for the current device and issue a session-bound access token.
// Refresh-token rotation is intentionally disabled.
export const refreshSession = async (refreshToken) => {
    if (!refreshToken) {
        throw new AppError("Refresh token missing.", 401);
    }

    const { sub: userId } = verifyRefreshToken(refreshToken);
    const tokenHash = hashRefreshToken(refreshToken);
    const now = new Date();

    return Prisma.$transaction(async (tx) => {
        const stored = await tx.refreshToken.findUnique({ where: { tokenHash } });
        const session = await tx.session.findUnique({
            where: { refreshTokenHash: tokenHash },
        });

        if (
            !stored ||
            !session ||
            stored.userId !== userId ||
            session.userId !== userId ||
            stored.revokedAt ||
            session.revokedAt ||
            stored.expiresAt <= now ||
            session.expiresAt <= now
        ) {
            throw new AppError("Invalid or expired refresh token.", 401);
        }

        const updated = await tx.session.updateMany({
            where: {
                id: session.id,
                userId,
                revokedAt: null,
                expiresAt: { gt: now },
            },
            data: { lastActiveAt: now },
        });

        if (updated.count !== 1) {
            throw new AppError("Invalid or expired refresh token.", 401);
        }

        return { accessToken: generateAccessToken(userId, session.id) };
    });
};

// Idempotent: logging out with an unknown or already-revoked token is fine.
export const logoutUser = async (refreshToken) => {
    if (!refreshToken) return;

    const tokenHash = hashRefreshToken(refreshToken);
    const revokedAt = new Date();

    await Prisma.$transaction([
        Prisma.refreshToken.updateMany({
            where: { tokenHash, revokedAt: null },
            data: { revokedAt },
        }),
        Prisma.session.updateMany({
            where: { refreshTokenHash: tokenHash, revokedAt: null },
            data: { revokedAt },
        }),
    ]);
};

// Return only live sessions belonging to the authenticated user.
export const listSessions = async (userId, currentSessionId) => {
    const sessions = await Prisma.session.findMany({
        where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { lastActiveAt: "desc" },
        select: {
            id: true,
            device: true,
            ipAddress: true,
            userAgent: true,
            createdAt: true,
            lastActiveAt: true,
            expiresAt: true,
        },
    });

    return sessions.map((session) => ({
        ...session,
        current: session.id === currentSessionId,
    }));
};

// Revoke one device session and its associated refresh-token record.
export const revokeSession = async (userId, sessionId) => {
    const session = await Prisma.session.findFirst({
        where: {
            id: sessionId,
            userId,
            revokedAt: null,
            expiresAt: { gt: new Date() },
        },
        select: { refreshTokenHash: true },
    });

    if (!session) {
        throw new AppError("Session not found or already revoked.", 404);
    }

    const revokedAt = new Date();
    await Prisma.$transaction(async (tx) => {
        const result = await tx.session.updateMany({
            where: { id: sessionId, userId, revokedAt: null },
            data: { revokedAt },
        });

        if (result.count !== 1) {
            throw new AppError("Session not found or already revoked.", 404);
        }

        await tx.refreshToken.updateMany({
            where: { tokenHash: session.refreshTokenHash, revokedAt: null },
            data: { revokedAt },
        });
    });

    return { revoked: true };
};

// Revoke every other device while preserving the session making this request.
export const revokeOtherSessions = async (userId, currentSessionId) => {
    const sessions = await Prisma.session.findMany({
        where: {
            userId,
            id: { not: currentSessionId },
            revokedAt: null,
            expiresAt: { gt: new Date() },
        },
        select: { id: true, refreshTokenHash: true },
    });

    if (sessions.length === 0) return { revokedCount: 0 };

    const sessionIds = sessions.map(({ id }) => id);
    const tokenHashes = sessions.map(({ refreshTokenHash }) => refreshTokenHash);
    const revokedAt = new Date();

    await Prisma.$transaction([
        Prisma.session.updateMany({
            where: { userId, id: { in: sessionIds }, revokedAt: null },
            data: { revokedAt },
        }),
        Prisma.refreshToken.updateMany({
            where: { userId, tokenHash: { in: tokenHashes }, revokedAt: null },
            data: { revokedAt },
        }),
    ]);

    return { revokedCount: sessionIds.length };
};
