
// instead of handling error sepearately for each controller 
// we create one plae taht formats and returns error consistently

const errorMiddleware=(err,req,res,next)=>{
    const statusCode= err.statusCode || 500;

    if(statusCode===500){
        console.log(error);
    }
    return res.status(statusCode).json({
        success:false,
        message:statusCode===500 ? "Internal server error": err.message,
    });
};

export default errorMiddleware