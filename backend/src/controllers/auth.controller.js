
import registerUser from "../services/auth.service.js";
import verifyEmailOTP from "../services/verifyEmail.service.js";
import resendOTP from "../services/resendOTP.service.js";

import login from "../services/login.service.js";
import { setRefreshTokenCookie } from "../utils/cookie.utils.js";


// Register user
const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        const result = await registerUser({
            name,
            email,
            password,
        });

        return res.status(201).json({
            success: true,
            message:
                result.message ||
                "Registration successful. Please verify your email.",
            requiresEmailVerification: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};


// login controller 

export const loginController = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const result = await loginUser({
            email,
            password,
        });

        setRefreshTokenCookie(res, result.refreshToken);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                user: result.user,
                accessToken: result.accessToken,
            },
        });

    } catch (error) {
        next(error);
    }
};





// Verify email OTP


export const verifyEmailOTPController = async (req, res, next) => {
    try {
        const { email, otp } = req.body;

        const result = await verifyEmailOTP(email, otp);

        setRefreshTokenCookie(res, result.refreshToken);

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                user: result.user,
                accessToken: result.accessToken,
            },
        });

    } catch (error) {
        next(error);
    }
};


// Resend OTP
export const resendOTPController = async (req, res, next) => {
    try {
        const { email } = req.body;

        const result = await resendOTP(email);

        return res.status(200).json({
            success: true,
            message: result.message,
        });
    } catch (error) {
        next(error);
    }
};

export default register;
