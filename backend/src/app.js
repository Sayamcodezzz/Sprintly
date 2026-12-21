import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'

import authRoutes from "./routes/auth.routes.js";
import errorMiddleware from './middleware/error.middleware.js';
import workspaceRoutes from "./routes/workspace.routes.js";
import projectRoutes from "./routes/project.routes.js";
import githubRoutes from "./routes/github.routes.js";
const app=express()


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

app.get("/health",(req,res)=>{
    res.status(200).json({
        success:true,
        message:"Project is running"
    })
})
app.use(errorMiddleware);

export default app;

