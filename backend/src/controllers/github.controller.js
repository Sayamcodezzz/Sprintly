
import { Octokit } from "octokit";

import {
    createOAuthState,
    consumeOAuthState,
    saveGitHubInstallation,
    getGitHubRepositories,
} from "../services/github.service.js";

import {
    githubApp,
    githubOAuthConfig,
} from "../config/github.js";

// Connect GitHub
export const connectGitHub = async (req, res) => {
    try {
        const state = createOAuthState(req.user.id);

        const params = new URLSearchParams({
            client_id: githubOAuthConfig.clientId,
            redirect_uri: githubOAuthConfig.callbackUrl,
            state,
        });

        return res.redirect(
            `https://github.com/login/oauth/authorize?${params.toString()}`
        );
    } catch (error) {
        console.error("GitHub connect error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to initiate GitHub connection.",
        });
    }
};

// GitHub OAuth Callback

export const githubCallback = async (req, res) => {
    console.log("\n========== GITHUB CALLBACK STARTED ==========");
    console.log("Callback received:", {
        hasCode: !!req.query.code,
        hasState: !!req.query.state,
        error: req.query.error || null,
    });

    try {
        const { code, state, error } = req.query;

        if (error) {
            console.log("GitHub authorization denied:", error);

            return res.redirect(
                `${process.env.FRONTEND_URL}/settings/integrations?github=cancelled`
            );
        }

        if (
            typeof code !== "string" ||
            typeof state !== "string"
        ) {
            throw new Error("Missing or invalid callback parameters.");
        }

        console.log("STEP 1: Validating OAuth state");

        const userId = consumeOAuthState(state);

        if (!userId) {
            throw new Error("OAuth state is invalid, expired, or already used.");
        }

        console.log("STEP 1 SUCCESS: OAuth state validated");

        console.log("STEP 2: Exchanging OAuth code");

        const { token } = await githubApp.oauth.createToken({ code });

        console.log("STEP 2 SUCCESS: OAuth token received");

        console.log("STEP 3: Fetching GitHub user");

        const userOctokit = new Octokit({ auth: token });

        const { data: githubUser } =
            await userOctokit.request("GET /user");

        console.log("STEP 3 SUCCESS: GitHub user:", githubUser.login);

        console.log("STEP 4: Fetching GitHub App installations");

        const { data: installationData } =
            await userOctokit.request("GET /user/installations");

        console.log(
            "STEP 4 SUCCESS: Installations found:",
            installationData.installations.length
        );

        const installation =
            installationData.installations.find(
                (item) =>
                    item.app_id === Number(process.env.GITHUB_APP_ID)
            );

        if (!installation) {
            throw new Error("Arinova Dev Connect installation not found.");
        }

        console.log("STEP 5: Installation found:", installation.id);

        console.log("STEP 6: Saving installation in database");

        await saveGitHubInstallation(userId, installation.id);

        console.log("STEP 6 SUCCESS: Installation saved");

        return res.redirect(
            `${process.env.FRONTEND_URL}/settings/integrations?github=connected`
        );

    } catch (error) {
        console.error("GITHUB CALLBACK FAILED:", error.message);
        console.error("GitHub API response:", error.response?.data);
        console.error("Error status:", error.status);

        return res.redirect(
            `${process.env.FRONTEND_URL}/settings/integrations?github=failed`
        );
    }
};


// Get GitHub repositories
export const getRepositories = async (req, res) => {
    try {
        const repositories = await getGitHubRepositories(
            req.user.id
        );

        return res.status(200).json({
            success: true,
            data: repositories,
        });

    } catch (error) {
        console.error(
            "GitHub repositories error:",
            error.message
        );

        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};
