
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { App } from "octokit";

const requiredEnv = [
    "GITHUB_APP_ID",
    "GITHUB_CLIENT_ID",
    "GITHUB_CLIENT_SECRET",
    "GITHUB_PRIVATE_KEY_PATH",
];

for (const key of requiredEnv) {
    if (!process.env[key]) {
        throw new Error(`Missing environment variable: ${key}`);
    }
}

const privateKeyPath = path.resolve(process.cwd(), process.env.GITHUB_PRIVATE_KEY_PATH);

if (!fs.existsSync(privateKeyPath)) {
    throw new Error(`GitHub private key not found: ${privateKeyPath}`);
}

const privateKey = fs.readFileSync(privateKeyPath, "utf8");

export const githubApp = new App({
    appId: process.env.GITHUB_APP_ID,
    privateKey,
    oauth: {
        clientId: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
    },
});

export const githubOAuthConfig = {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackUrl: process.env.GITHUB_CALLBACK_URL,
};
