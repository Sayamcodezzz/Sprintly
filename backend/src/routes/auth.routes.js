import {Router} from "express"
import validate from "../middleware/validate.middleware.js"
import {register} from "../controllers/auth.controller.js"
import {registerSchema} from "../validators/auth.validator"

const router = Router();

router.post("/register",validate(registerSchema),register)

export default router;