import Prisma from "../config/db.js";
import AppError from "../utils/AppError.js";
import { verifyAccessToken } from "../utils/token.utils.js";

// Access tokens are bound to a database session so revoking a device also
// invalidates its already-issued access tokens.
const authenticate = async (req, res, next) => {
    const parts = (req.headers.authorization ?? "").trim().split(/\s+/);

    if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
        throw new AppError("Authentication required.", 401);
    }

    const payload = verifyAccessToken(parts[1]);

    if (typeof payload.sid !== "string") {
        throw new AppError("Invalid or expired access token.", 401);
    }

    const session = await Prisma.session.findFirst({
        where: {
            id: payload.sid,
            userId: payload.sub,
            revokedAt: null,
            expiresAt: { gt: new Date() },
        },
        select: { id: true },
    });

    if (!session) {
        throw new AppError("Session is invalid or has been revoked.", 401);
    }

    req.user = { id: payload.sub, sessionId: session.id };
    next();
};

export default authenticate;
