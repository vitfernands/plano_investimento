import { Hono } from 'hono'
import { type } from 'arktype'
import { inputType } from '../middleware/inputType'
import * as entregaController from "../controllers/entregaController"
const route = new Hono()

const Entrega = type({
    qtd_entregue     : "number.integer > 0",
    "motivo_entrega?": "string"
})

const Revogacao = type({
    qtd_entregue  : "number.integer > 0",
    motivo_entrega: "string > 0"
})

route.post("/itensPlano/:cd_item_plano/entregas", inputType(Entrega), entregaController.createEntrega)
route.post("/itensPlano/:cd_item_plano/revogacoes", inputType(Revogacao), entregaController.createRevogacao)
route.get("/itensPlano/:cd_item_plano/entregas", entregaController.getEntregasItemPlano)
route.get("/entregas", entregaController.getEntregas)
route.get("/entregas/:cd_entrega", entregaController.getEntrega)

export { route }