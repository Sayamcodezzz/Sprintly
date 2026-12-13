
import Prisma from "../config/db.js";
import bcrypt from "bcrypt";
import createOTP from "./otpCreation.service.js";

const registerUser = async ({ name, email, password }) => {
    const normalisedEmail = email.trim().toLowerCase();

    // 1. Check whether user already exists
    const existingUser = await Prisma.user.findUnique({
        where: {
            email: normalisedEmail,
        },
        select: {
            id: true,
            email: true,
            emailVerified: true,
        },
    });

    // 2. Handle existing user
    if (existingUser) {
        if (existingUser.emailVerified) {
            const error = new Error(
                "User already exists. Please login."
            );
            error.statusCode = 409;
            throw error;
        }

        // Existing account is unverified
        await createOTP(existingUser.id, existingUser.email);

        return {
            message: "Account already registered but email is not verified. A new OTP has been sent.",
            requiresEmailVerification: true,
        };
    }

    // 3. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    try {
        // 4. Create new user
        const newUser = await Prisma.user.create({
            data: {
                name: name.trim(),
                email: normalisedEmail,
                password: hashedPassword,
            },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
            },
        });

        // 5. Generate and send OTP
        await createOTP(newUser.id, newUser.email);

        return {
            ...newUser,
            requiresEmailVerification: true,
        };

    } catch (error) {
        if (error.code === "P2002") {
            const duplicateError = new Error(
                "Email is already registered."
            );
            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        throw error;
    }
};

export default registerUser;
