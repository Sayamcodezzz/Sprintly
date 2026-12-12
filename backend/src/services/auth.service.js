import Prisma from '../config/db.js'
import bcrypt from 'bcrypt'
import createEmailVerification from "./emailVerification.service.js";

const registerUser = async ({name, email, password}) => {
    const normalisedEmail = email.trim().toLowerCase();

    const existingUser = await Prisma.user.findUnique({
        where: {
            email: normalisedEmail
        },
        select: {
            id: true,
        },
    });

    if(existingUser){
       const error= new Error("User is already existed ");
       error.statusCode=409;
       throw error;
    }

    const hashedPassword= await  bcrypt.hash(password,12);

    try {
        const newUser= await Prisma.user.create({
            data:{
                name:name.trim(),
                email:normalisedEmail,
                password:hashedPassword,
            },
            select:{
                id:true,
                name:true,
                email:true,
                createdAt:true,
            }
        });

        await createEmailVerification(newUser.id, newUser.email);
        return newUser;

    } catch (error) {
        if(error.code==="P2002"){
            const duplicateError= new Error('Email is already regitered');
            duplicateError.statusCode=409;
            throw duplicateError
        }
        throw error;
        
    }
}


export default registerUser;