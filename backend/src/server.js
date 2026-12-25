import "dotenv/config";
import app from "./app.js";
import Prisma from "./config/db.js";
import { redisPublisher, redisSubscriber } from "./config/redis.js";
import { initializeWebSocket } from "./websocket/socket.server.js";
import { startOutboxWorker, stopOutboxWorker } from "./workers/outbox.worker.js";

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
    console.log("Sprintly is running on " + PORT);
});
const wss = initializeWebSocket(server);
startOutboxWorker();

let isShuttingDown = false;

const shutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(signal + " received. Shutting down Sprintly...");

    try {
        const httpClosed = new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });

        for (const socket of wss.clients) {
            socket.close(1001, "Server shutting down");
        }

        const websocketClosed = new Promise((resolve) => {
            wss.close(() => resolve());
        });

        await stopOutboxWorker();
        await Promise.all([httpClosed, websocketClosed]);
        await Prisma.$disconnect();
        redisPublisher.disconnect();
        redisSubscriber.disconnect();

        console.log("Sprintly shutdown complete");
        process.exit(0);
    } catch (error) {
        console.error("Error during graceful shutdown:", error);
        redisPublisher.disconnect();
        redisSubscriber.disconnect();
        process.exit(1);
    }
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
