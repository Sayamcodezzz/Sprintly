import  registerUser from '../services/auth.service.js'

const register = async(req,res,next)=>{

    try {
        const {name,email,password}=req.body
        const user=await  registerUser({
            name,
            email,
            password
        });
        res.status(201).json({
            succes:true,
            mmessage:"Registtration successful",
            data:user,
        })
    } catch (error) {
        next(error)
    }
}
export default register;