
import crypto from "node:crypto";
import jwt from "jsonwebtoken";

export const generateAccessToken = (userId) => {
    return jwt.sign(
        {
            sub: userId,
            type: "access",
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1d",
        }
    );
};

export const generateRefreshToken = (userId) => {
    return jwt.sign(
        {
            sub: userId,
            type: "refresh",
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d",
        }
    );
};

export const verifyRefreshToken = (token) => {
    try {
        const payload = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (
            payload.type !== "refresh" ||
            typeof payload.sub !== "string"
        ) {
            throw new Error("Invalid refresh token payload");
        }

        return payload;
    } catch {
        const error = new Error("Invalid or expired refresh token.");
        error.statusCode = 401;
        throw error;
    }
};

export const hashRefreshToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};
