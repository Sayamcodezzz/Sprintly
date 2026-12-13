import { REFRESH_TOKEN_TTL_MS } from "./token.utils.js";

export const REFRESH_COOKIE_NAME = "refreshToken";

// Options must match between set and clear, otherwise the browser keeps the cookie.
const baseOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
});

export const setRefreshTokenCookie = (res, refreshToken) => {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
        ...baseOptions(),
        maxAge: REFRESH_TOKEN_TTL_MS,
    });
};

export const clearRefreshTokenCookie = (res) => {
    res.clearCookie(REFRESH_COOKIE_NAME, baseOptions());
};
