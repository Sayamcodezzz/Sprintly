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

const getSessionMetadata = (req) => {
    const userAgent = req.get("user-agent") ?? "";
    let browser = "Unknown browser";
    let platform = "Unknown device";

    if (/Edg\//i.test(userAgent)) browser = "Edge";
    else if (/Firefox\//i.test(userAgent)) browser = "Firefox";
    else if (/Chrome\//i.test(userAgent)) browser = "Chrome";
    else if (/Safari\//i.test(userAgent)) browser = "Safari";

    if (/Android/i.test(userAgent)) platform = "Android";
    else if (/iPhone|iPad|iPod/i.test(userAgent)) platform = "iOS";
    else if (/Windows/i.test(userAgent)) platform = "Windows";
    else if (/Mac OS X|Macintosh/i.test(userAgent)) platform = "macOS";
    else if (/Linux/i.test(userAgent)) platform = "Linux";

    return {
        device: `${browser} on ${platform}`,
        ipAddress: req.ip ?? null,
        userAgent: userAgent || null,
    };
};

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
    const { user, accessToken, refreshToken } = await verifyEmailOTPService(req.body, getSessionMetadata(req));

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
    const { user, accessToken, refreshToken } = await loginUser(req.body, getSessionMetadata(req));

    setRefreshTokenCookie(res, refreshToken);

    res.status(200).json({
        success: true,
        message: "Login successful",
        data: { user, accessToken },
    });
};

export const refresh = async (req, res) => {
    try {
        const { accessToken } = await refreshSession(
            req.cookies?.[REFRESH_COOKIE_NAME]
        );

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
