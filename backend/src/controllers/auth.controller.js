import {
    loginUser,
    logoutUser,
    refreshSession,
    registerUser,
    resendOTP as resendOTPService,
    verifyEmailOTP as verifyEmailOTPService,
} from "../services/auth.service.js";
import {
    REFRESH_COOKIE_NAME,
    clearRefreshTokenCookie,
    setRefreshTokenCookie,
} from "../utils/cookie.utils.js";

// Express 5 forwards errors from async handlers to error.middleware.js
// automatically, so no try/catch is needed unless a handler must clean up.

export const register = async (req, res) => {
    const data = await registerUser(req.body);

    res.status(201).json({
        success: true,
        message: "Registration successful. Please check your email for a verification code.",
        requiresEmailVerification: true,
        data,
    });
};

export const verifyEmail = async (req, res) => {
    const { user, accessToken, refreshToken } = await verifyEmailOTPService(req.body);

    setRefreshTokenCookie(res, refreshToken);

    res.status(200).json({
        success: true,
        message: "Email verified successfully",
        data: { user, accessToken },
    });
};

export const resendOTP = async (req, res) => {
    const { message } = await resendOTPService(req.body);

    res.status(200).json({ success: true, message });
};

export const login = async (req, res) => {
    const { user, accessToken, refreshToken } = await loginUser(req.body);

    setRefreshTokenCookie(res, refreshToken);

    res.status(200).json({
        success: true,
        message: "Login successful",
        data: { user, accessToken },
    });
};

export const refresh = async (req, res) => {
    try {
        const { accessToken, refreshToken } = await refreshSession(
            req.cookies?.[REFRESH_COOKIE_NAME]
        );

        setRefreshTokenCookie(res, refreshToken);

        res.status(200).json({ success: true, data: { accessToken } });
    } catch (error) {
        // A rejected token is useless, so stop the browser from sending it again.
        clearRefreshTokenCookie(res);
        throw error;
    }
};

export const logout = async (req, res) => {
    await logoutUser(req.cookies?.[REFRESH_COOKIE_NAME]);

    clearRefreshTokenCookie(res);

    res.status(200).json({ success: true, message: "Logged out" });
};
