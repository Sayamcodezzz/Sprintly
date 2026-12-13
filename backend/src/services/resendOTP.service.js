import Prisma from "../config/db.js"

import createOTP from "./otpCreation.service.js"

const resendOTP = async (email)=>{
    const normalisedEmail = email.trim().toLowerCase();

    // find user 
    const user = await Prisma.user.findUnique({
        where :{
            email:normalisedEmail,
        },
        select:{
            id:true,
            email:true,
            emailVerified:true,
        }
    });

    if(!user){
        const error = new Error("User not found");
        error.statusCode= 404;
        throw error;
    }

    if(user.emailVerified){
        const error = new Error("User is already verified");
        error.statusCode=409;
        throw error;
    }


    // generate and resend otp;

    await createOTP(user.id , user.email);
    return {
        message :"A new verification otp has been sent",
    }

}

export default resendOTP;