import Prisma from "../config/db.js";
import {hashRefreshToken} from "../utils/token.utils.js";

const createRefreshTokenSession = async (userId, refreshToken) => {
    const tokenHash = hashRefreshToken(refreshToken);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await Prisma.refreshToken.create({
        data: {
            userId,
            tokenHash,
            expiresAt,
        },
    });
};

export default createRefreshTokenSession;