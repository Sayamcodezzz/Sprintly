import "dotenv/config"
import sendEmail from "./services/email.service.js"

const test = async ()=>{
    try {
        const result = await sendEmail(
            "sayamkhajuria@gmail.com",
            "Sprintly email test",
            `<h1>Hello from SPrintly !</h1><p>Resend iw workinh</p>`
        )
        console.log("Email sent:",result.id);
    } catch (error) {
        console.error("Email is failed ", error.message )
    }
}
test();