import { Hono } from 'hono'
import { route as auth } from './authRoute'
import { route as usuario } from './usuarioRoute'
import { route as item } from './itemRoutes'

export const routes = new Hono()
routes.route('/', auth)
routes.route('/', usuario)
routes.route('/', item)
