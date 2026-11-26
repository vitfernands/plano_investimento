import { Hono } from 'hono'
import { type } from 'arktype'
import { inputType } from '../middleware/inputType'
import * as centroController from "../controllers/centroCustoController"
const route = new Hono()

const centroCusto = type({
    ds_centro_custo: "string > 0"
})

const centroCustoUpdate = type({
    "ds_centro_custo?": "string > 0",
    "ativo?"          : "'S' | 'N'"
})

route.post("/centroCusto", inputType(centroCusto), centroController.createCentro)
route.get("/centroCusto", centroController.getCentrosCusto)
route.get("/centroCusto/:cd_centro_custo", centroController.getCentroCusto)
route.put("/centroCusto/:cd_centro_custo", inputType(centroCustoUpdate), centroController.updateCentroCusto)

export { route }