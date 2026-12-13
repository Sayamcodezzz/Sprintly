import AppError from "../utils/AppError.js";
import { verifyAccessToken } from "../utils/token.utils.js";

// Protects a route: requires `Authorization: Bearer <accessToken>`.
// On success, req.user.id holds the authenticated user's id.
//
//   router.get("/projects", authenticate, listProjects);
const authenticate = (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");

    if (scheme !== "Bearer" || !token) {
        throw new AppError("Authentication required.", 401);
    }

    req.user = { id: verifyAccessToken(token).sub };

    next();
};

export default authenticate;
