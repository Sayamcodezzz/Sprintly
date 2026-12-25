import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import Prisma from './config/db.js';

import { redisPublisher,redisSubscriber } from './config/redis.js';

import authRoutes from "./routes/auth.routes.js";
import errorMiddleware from './middleware/error.middleware.js';
import workspaceRoutes from "./routes/workspace.routes.js";
import projectRoutes from "./routes/project.routes.js";
import githubRoutes from "./routes/github.routes.js";
import messageRoutes from "./routes/message.routes.js";



const app=express();


app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({extended:true}));
app.use(
    cors({
        origin:process.env.CLIENT_URL,
        credentials:true,
    })
);


app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api", projectRoutes);

app.use("/api/github", githubRoutes);

app.use("/api", messageRoutes);

// app.get("/health", async (req, res) => {
//     const health = {
//         server: "ok",
//         database: "unknown",
//         redisPublisher: "unknown",
//         redisSubscriber: "unknown"
//     };

//     try {
//         await Prisma.$queryRaw`SELECT 1`;
//         health.database = "ok";
//     } catch (error) {
//         health.database = "unavailable";
//     }

//     const checkRedis = async (client) => {
//         if (client.status !== "ready") {
//             return "unavailable";
//         }

//         try {
//             await client.ping();
//             return "ok";
//         } catch (error) {
//             return "unavailable";
//         }
//     };

//     const [publisher, subscriber] = await Promise.all([
//         checkRedis(redisPublisher),
//         checkRedis(redisSubscriber)
//     ]);

//     health.redisPublisher = publisher;
//     health.redisSubscriber = subscriber;

//     const healthy = Object.values(health)
//         .every(status => status === "ok");

//     return res.status(healthy ? 200 : 503).json({
//         success: healthy,
//         health
//     });
// });


app.use(errorMiddleware);

export default app;

