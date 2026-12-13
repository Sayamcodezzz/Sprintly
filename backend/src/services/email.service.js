 import { subscribe } from "node:diagnostics_channel";
import transpoter from "../config/mailer.js";


 const sendEmail= async (to, subject , html)=>{
    const info = await transpoter.sendMail({
        from:process.env.EMAIL_FROM,
        to,
        subject,
        html
    });

    return {
        messageId: info.messageId,
        accepted: info.accepted,
    }
 }

 export default sendEmail;