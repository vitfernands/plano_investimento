import { Hono } from 'hono'
import { type } from 'arktype'
import { inputType } from '../middleware/inputType'
import * as itemController from "../controllers/itemController"
const route = new Hono()

const Item = type({
    ds_item: "string > 0"
})

const ItemUpdate = type({
    "ds_item?": "string > 0",
    "ativo?"  : "'S' | 'N'"
})

route.post("/item", inputType(Item), itemController.createItem)
route.get("/item", itemController.getItems)
route.get("/item/:cd_item", itemController.getItem)
route.put("/item/:cd_item", inputType(ItemUpdate), itemController.updateItem)
route.delete("/item/:cd_item", itemController.deleteItem)

export { route }
