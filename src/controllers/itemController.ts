import type { Context } from "hono"
import { db } from "../database-connect"
import { usuarioLogado } from "./authController"

const CAMPOS_ITEM = `
  cd_item, ds_item, dt_criacao, dt_modificacao,
  usuario_criacao, usuario_modificacao, ativo
`

function lerCdItem(c: Context): number | null {
  const cd_item = Number(c.req.param("cd_item"))
  if (!Number.isInteger(cd_item) || cd_item <= 0) return null
  return cd_item
}

function itemExiste(cd_item: number) {
  return db.query(`SELECT 1 FROM itens WHERE cd_item = :cd_item`)
    .get({ ":cd_item": cd_item })
}

export async function createItem(c: Context) {
  // usuario_criacao é NOT NULL, então precisa haver um usuário logado
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const body = await c.req.json()
  const ds_item = typeof body.ds_item === "string" ? body.ds_item.trim() : ""

  if (!ds_item) return c.json({ erro: "Descrição do item deve ser informada" }, 400)

  const data = db.query(`
    INSERT INTO itens (ds_item, usuario_criacao)
    VALUES (:ds_item, :usuario_criacao)
    RETURNING ${CAMPOS_ITEM}
  `).get({
    ":ds_item": ds_item,
    ":usuario_criacao": usuario.cd_usuario
  })

  return c.json(data, 201)
}

export function getItems(c: Context) {
  const ativo = c.req.query("ativo")

  if (ativo !== undefined && ativo !== "S" && ativo !== "N")
    return c.json({ erro: "ativo deve ser 'S' ou 'N'" }, 400)

  const data = db.query(`
    SELECT ${CAMPOS_ITEM} FROM itens
    WHERE (:ativo IS NULL OR ativo = :ativo)
    ORDER BY cd_item
  `).all({ ":ativo": ativo ?? null })

  return c.json(data)
}

export function getItem(c: Context) {
  const cd_item = lerCdItem(c)
  if (!cd_item) return c.json({ erro: "cd_item inválido" }, 400)

  const data = db.query(`
    SELECT ${CAMPOS_ITEM} FROM itens WHERE cd_item = :cd_item
  `).get({ ":cd_item": cd_item })

  if (!data) return c.json({ erro: "item não encontrado" }, 404)

  return c.json(data)
}

export async function updateItem(c: Context) {
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const cd_item = lerCdItem(c)
  if (!cd_item) return c.json({ erro: "cd_item inválido" }, 400)

  const body = await c.req.json()

  // Campos opcionais: só atualiza o que vier no body
  let ds_item: string | null = null
  if (body.ds_item !== undefined) {
    ds_item = typeof body.ds_item === "string" ? body.ds_item.trim() : ""
    if (!ds_item) return c.json({ erro: "Descrição do item não pode ser vazia" }, 400)
  }

  const ativo = body.ativo ?? null
  if (ativo !== null && ativo !== "S" && ativo !== "N")
    return c.json({ erro: "ativo deve ser 'S' ou 'N'" }, 400)

  if (ds_item === null && ativo === null)
    return c.json({ erro: "informe ds_item e/ou ativo para atualizar" }, 400)

  if (!itemExiste(cd_item)) return c.json({ erro: "item não encontrado" }, 404)

  const data = db.query(`
    UPDATE itens SET
      ds_item             = COALESCE(:ds_item, ds_item),
      ativo               = COALESCE(:ativo, ativo),
      usuario_modificacao = :usuario_modificacao,
      dt_modificacao      = CURRENT_TIMESTAMP
    WHERE cd_item = :cd_item
    RETURNING ${CAMPOS_ITEM}
  `).get({
    ":cd_item": cd_item,
    ":ds_item": ds_item,
    ":ativo": ativo,
    ":usuario_modificacao": usuario.cd_usuario
  })

  if (!data) return c.json({ erro: "nenhum item foi atualizado" }, 500)

  return c.json(data)
}

export function deleteItem(c: Context) {
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const cd_item = lerCdItem(c)
  if (!cd_item) return c.json({ erro: "cd_item inválido" }, 400)

  if (!itemExiste(cd_item)) return c.json({ erro: "item não encontrado" }, 404)

  const data = db.query(`
    UPDATE itens SET
      ativo               = 'N',
      usuario_modificacao = :usuario_modificacao,
      dt_modificacao      = CURRENT_TIMESTAMP
    WHERE cd_item = :cd_item
    RETURNING ${CAMPOS_ITEM}
  `).get({
    ":cd_item": cd_item,
    ":usuario_modificacao": usuario.cd_usuario
  })

  return c.json({ msg: "item inativado", item: data })
}
