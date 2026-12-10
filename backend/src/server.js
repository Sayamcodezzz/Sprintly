import app from "./app.js";
import 'dotenv'
const PORT= process.env.PORT||5000;

const server = app.listen(PORT,()=>{
    console.log(`Sprintly is runnning on ${PORT}`);
})

