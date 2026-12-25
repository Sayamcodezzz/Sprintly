
import crypto from "node:crypto";
import { githubApp } from "../config/github.js";
import Prisma from "../config/db.js";

// Create persistent OAuth state
export const createOAuthState = async (userId) => {
    const state = crypto.randomBytes(32).toString("hex");

    await Prisma.gitHubOAuthState.create({
        data: {
            state,
            userId,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
    });

    return state;
};

// Validate and consume OAuth state
export const consumeOAuthState = async (state) => {
    return Prisma.$transaction(async (tx) => {
        const data = await tx.gitHubOAuthState.findUnique({
            where: { state },
        });

        if (!data) {
            throw new Error("Invalid or expired GitHub OAuth state.");
        }

        // Delete state so it cannot be reused
        await tx.gitHubOAuthState.delete({
            where: { state },
        });

        if (data.expiresAt < new Date()) {
            throw new Error("GitHub OAuth state has expired.");
        }

        return data.userId;
    });
};

// Save GitHub installation
export const saveGitHubInstallation = async (
    userId,
    installationId
) => {
    const installation = await githubApp.octokit.request(
        "GET /app/installations/{installation_id}",
        { installation_id: installationId }
    );

    const account = installation.data.account;

    if (!account?.login) {
        throw new Error(
            "Unable to identify GitHub installation account."
        );
    }

    return Prisma.gitHubInstallation.upsert({
        where: { userId },
        create: {
            userId,
            installationId: String(installationId),
            accountLogin: account.login,
            accountType: account.type ?? null,
        },
        update: {
            installationId: String(installationId),
            accountLogin: account.login,
            accountType: account.type ?? null,
        },
    });
};

// Get user's GitHub installation
export const getUserGitHubInstallation = async (userId) => {
    return Prisma.gitHubInstallation.findUnique({
        where: { userId },
    });
};

// Get GitHub repositories
export const getGitHubRepositories = async (userId) => {
    const installation = await getUserGitHubInstallation(userId);

    if (!installation) {
        throw new Error("GitHub account is not connected.");
    }

    const octokit = await githubApp.getInstallationOctokit(
        Number(installation.installationId)
    );

    const repositories = await octokit.paginate(
        "GET /installation/repositories",
        { per_page: 100 }
    );

    return repositories.map((repo) => ({
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        private: repo.private,
        htmlUrl: repo.html_url,
        description: repo.description,
        defaultBranch: repo.default_branch,
    }));
};
