import { Hono } from 'hono'
import { type } from 'arktype'
import { inputType } from '../middleware/inputType'
import * as planoController from "../controllers/planoInvestimentoController"
const route = new Hono()

const planoInvestimento = type({
    ds_plano : "string > 0",
    ano_plano: "number > 0"
})

const planoInvestimentoUpdate = type({
    "ds_plano?" : "string > 0",
    "ano_plano?": "number > 0",
    "ativo?"    : "'S' | 'N'"
})

route.post("/planos", inputType(planoInvestimento), planoController.createPlano)
route.get("/planos", planoController.getPlanos)
route.get("/planos/:cd_plano", planoController.getPlano)
route.put("/planos/:cd_plano", inputType(planoInvestimentoUpdate), planoController.updatePlano)
route.delete("/planos/:cd_plano", planoController.deletePlano)

export { route }