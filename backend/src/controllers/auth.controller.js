
import registerUser from "../services/auth.service.js";
import verifyEmailOTP from "../services/verifyEmail.service.js";

import resendOTP from "../services/resendOTP.service.js";

// Register user
const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        const user = await registerUser({
            name,
            email,
            password,
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful. Please verify your email.",
            data: user,
        });

    } catch (error) {
        next(error);
    }
};

export const verifyEmailOTPController = async (req, res, next) => {
    try {
        const { email, otp } = req.body;

        const result = await verifyEmailOTP(email, otp);

        return res.status(200).json({
            success: true,
            message: result.message,
        });

    } catch (error) {
        next(error);
    }
};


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
