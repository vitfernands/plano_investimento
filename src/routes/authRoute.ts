import { Hono } from 'hono'
import { type } from 'arktype'
import { inputType } from '../middleware/inputType'
import * as authController from "../controllers/authController"
const route = new Hono()

const Login = type({
    email: "string.email",
    senha: "string"
})

route.post("/login", inputType(Login), authController.login)
route.post("/logout", authController.logout)
route.get("/user", authController.getUser)

export { route }
