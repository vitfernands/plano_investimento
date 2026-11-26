import { Hono } from 'hono'
import { type } from 'arktype'
import { inputType } from '../middleware/inputType'
import * as usuariosController from "../controllers/usuarioController"
const route = new Hono()

const Usuario = type({
    nm_usuario: "string > 0",
    email     : "string.email",
    senha     : "string > 0"
})

const UsuarioUpdate = type({
    "nm_usuario?": "string > 0",
    "email?"     : "string.email",
    "senha?"     : "string > 0",
    "ativo?"     : "'S' | 'N'"
})

route.get("/usuarios", usuariosController.listAll)
route.get("/usuarios/:cd_usuario", usuariosController.listOne)
route.post("/usuarios", inputType(Usuario),usuariosController.createUser)
route.put("/usuarios/:cd_usuario", inputType(UsuarioUpdate),usuariosController.updateOne)
route.delete("/usuarios/:cd_usuario", usuariosController.deleteOne)

export { route }    