import express, { urlencoded } from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'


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

app.get("/health",(req,res)=>{
    res.status(200).json({
        success:true,
        message:"Project is running"
    })
})

export default app;