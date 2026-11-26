import { Hono } from 'hono'
import { type } from 'arktype'
import { inputType } from '../middleware/inputType'
import * as itemPlanoController from "../controllers/itensPlanoInvestimentoController"
const route = new Hono()

const ItemPlano = type({
    cd_plano_investimento: "number.integer > 0",
    cd_centro_custo      : "number.integer > 0",
    cd_item              : "number.integer > 0",
    qtd_total            : "number.integer > 0"
})

const ItemPlanoUpdate = type({
    qtd_total: "number.integer > 0"
})

route.post("/itensPlano", inputType(ItemPlano), itemPlanoController.createItemPlano)
route.get("/itensPlano", itemPlanoController.getItensPlano)
route.get("/itensPlano/:cd_item_plano", itemPlanoController.getItemPlano)
route.put("/itensPlano/:cd_item_plano", inputType(ItemPlanoUpdate), itemPlanoController.updateItemPlano)
route.delete("/itensPlano/:cd_item_plano", itemPlanoController.deleteItemPlano)

export { route }