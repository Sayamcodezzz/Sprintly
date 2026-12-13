import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import AppError from "./AppError.js";

// Single source of truth for token lifetimes.
export const ACCESS_TOKEN_TTL_SECONDS = 24 * 60 * 60; // 1 day
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const sign = (userId, type, ttlSeconds, sessionId) =>
    jwt.sign(
        { sub: userId, type, ...(sessionId ? { sid: sessionId } : {}) },
        process.env.JWT_SECRET,
        {
        expiresIn: ttlSeconds,
        // Random id so two tokens issued in the same second are never identical.
        // (Without it, logging in twice within one second produced the same
        // refresh token and hit the unique constraint on tokenHash.)
            jwtid: crypto.randomUUID(),
        }
    );

// Both token types share one secret, so `type` is checked on every verify.
// This stops a refresh token from being accepted as an access token.
const verify = (token, expectedType, failureMessage) => {
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"],
        });

        if (payload.type !== expectedType || typeof payload.sub !== "string") {
            throw new Error("Unexpected token payload");
        }

        return payload;
    } catch {
        throw new AppError(failureMessage, 401);
    }
};

export const generateAccessToken = (userId, sessionId) =>
    sign(userId, "access", ACCESS_TOKEN_TTL_SECONDS, sessionId);

export const generateRefreshToken = (userId) =>
    sign(userId, "refresh", REFRESH_TOKEN_TTL_MS / 1000);

export const verifyAccessToken = (token) =>
    verify(token, "access", "Invalid or expired access token.");

export const verifyRefreshToken = (token) =>
    verify(token, "refresh", "Invalid or expired refresh token.");

// Only the hash is stored in the database, never the token itself.
export const hashRefreshToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");
