import type { Context } from "hono"
import { setCookie, getCookie, deleteCookie } from "hono/cookie"
import { db } from "../database-connect"

const loggedUsers: any = {}

export function usuarioLogado(c: Context) {
  const sesuuid = getCookie(c, "ses")
  if (!sesuuid) return null
  return loggedUsers[sesuuid] ?? null
}

export async function login(c: Context) {
  const body = await c.req.json()
  const query = db.query(`
    SELECT cd_usuario, email, nm_usuario, senha_hash FROM usuarios
    WHERE email=:email AND ativo = 'S'
    LIMIT 1
  `)
  const data: any = query.get({ ":email": body.email })
  if (!data)
    return c.json({ msg: "usuário não encontrado" }, { status: 404 })
  const isMatch = await Bun.password.verify(body.senha, data.senha_hash)
  if (!isMatch)
    return c.json({ msg: "senha inválida" }, { status: 401 })
  const uuid = crypto.randomUUID()
  delete data.senha_hash
  loggedUsers[uuid] = data
  setCookie(c, "ses", uuid)
  return c.json(isMatch)
}

export function logout(c: Context) {
  const sesuuid = getCookie(c, "ses")
  if (sesuuid) delete loggedUsers[sesuuid]
  deleteCookie(c, "ses")
  return c.json({ msg: "logout realizado" })
}

export function getUser(c: Context) {
  const sesuuid = getCookie(c, "ses")
  if (!sesuuid)
    return c.json({ msg: "cookie ses não definido" }, { status: 400 })
  const data = loggedUsers[sesuuid]
  if (!data)
    return c.json({ msg: "usuário não logado" }, { status: 400 })
  return c.json(data)
}
