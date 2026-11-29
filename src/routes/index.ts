import { Hono } from 'hono'
import { route as auth } from './authRoute'
import { route as usuario } from './usuarioRoute'
import { route as item } from './itemRoutes'
import { route as centroCusto } from './centrosCustoRoutes'
import { route as plano } from './planosInvestimentoRoutes'
import { route as itemPlano } from './itensPlanoInvestimentoRoutes'
import { route as entrega } from './entregaRoute'

export const routes = new Hono()
routes.route('/', auth)
routes.route('/', usuario)
routes.route('/', item)
routes.route('/', centroCusto)
routes.route('/', plano)
routes.route('/', itemPlano)
routes.route('/', entrega)