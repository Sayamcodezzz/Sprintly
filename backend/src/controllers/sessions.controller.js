import {
    listSessions as listSessionsService,
    revokeOtherSessions as revokeOtherSessionsService,
    revokeSession as revokeSessionService,
} from "../services/auth.service.js";

export const listSessions = async (req, res) => {
    const sessions = await listSessionsService(req.user.id, req.user.sessionId);

    res.status(200).json({
        success: true,
        data: { sessions },
    });
};

export const revokeSession = async (req, res) => {
    await revokeSessionService(req.user.id, req.params.sessionId);

    res.status(200).json({
        success: true,
        message: "Session revoked successfully.",
    });
};

export const revokeOtherSessions = async (req, res) => {
    const result = await revokeOtherSessionsService(req.user.id, req.user.sessionId);

    res.status(200).json({
        success: true,
        message: "Other sessions revoked successfully.",
        data: result,
    });
};
