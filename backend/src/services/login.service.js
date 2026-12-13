
import Prisma from "../config/db.js";
import bcrypt from "bcrypt";

import {
    generateAccessToken,
    generateRefreshToken,
} from "../utils/token.utils.js";

import createRefreshTokenSession from "./refreshtoken.service.js";

const loginUser = async ({ email, password }) => {
    const normalisedEmail = email.trim().toLowerCase();

    // 1. Find user
    const user = await Prisma.user.findUnique({
        where: {
            email: normalisedEmail,
        },
        select: {
            id: true,
            name: true,
            email: true,
            password: true,
            emailVerified: true,
        },
    });

    // 2. Check user existence
    if (!user) {
        const error = new Error("Invalid email or password.");
        error.statusCode = 401;
        throw error;
    }

    // 3. Check email verification
    if (!user.emailVerified) {
        const error = new Error(
            "Please verify your email before logging in."
        );
        error.statusCode = 403;
        throw error;
    }

    // 4. Verify password
    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        const error = new Error("Invalid email or password.");
        error.statusCode = 401;
        throw error;
    }

    // 5. Generate JWT tokens
    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // 6. Store hashed refresh token in PostgreSQL
    await createRefreshTokenSession(user.id, refreshToken);

    // 7. Return user details and tokens
    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
        accessToken,
        refreshToken,
    };
};

export default loginUser;
