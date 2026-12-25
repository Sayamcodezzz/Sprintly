
import Prisma from "../config/db.js";
import { verifyAccessToken } from "../utils/token.utils.js";

// ==========================================
// AUTHENTICATE WEBSOCKET CONNECTION
// ==========================================

export const authenticateSocket = async (socket, token) => {
    try {
        if (!token || typeof token !== "string") {
            throw new Error("Authentication required");
        }

        // Verify JWT and access-token type.
        const payload = verifyAccessToken(token);

        // Access tokens must contain a session ID.
        if (typeof payload.sid !== "string") {
            throw new Error("Invalid session");
        }

        // Verify that the session is active.
        const session = await Prisma.session.findFirst({
            where: {
                id: payload.sid,
                userId: payload.sub,
                revokedAt: null,
                expiresAt: {
                    gt: new Date()
                }
            },
            select: {
                id: true
            }
        });

        if (!session) {
            throw new Error("Session is invalid or revoked");
        }

        // Attach authenticated identity to socket.
        socket.user = {
            id: payload.sub,
            sessionId: session.id
        };

        socket.isAuthenticated = true;

        return true;

    } catch (error) {
        if (socket.readyState === 1) {
            socket.close(1008, "Authentication failed");
        }

        return false;
    }
};
