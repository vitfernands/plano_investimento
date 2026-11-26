import type { Context } from "hono"
import { db } from "../database-connect"
import { usuarioLogado } from "./authController"

const CAMPOS_ITEM_PLANO = `
  cd_item_plano, cd_plano_investimento, cd_centro_custo, cd_item,
  qtd_total, qtd_disponivel, qtd_entregue,
  usuario_criacao, usuario_modificacao, dt_criacao, dt_modificacao
`

function lerCdItemPlano(c: Context): number | null {
  const cd_item_plano = Number(c.req.param("cd_item_plano"))
  if (!Number.isInteger(cd_item_plano) || cd_item_plano <= 0) return null
  return cd_item_plano
}

function buscarItemPlano(cd_item_plano: number): any {
  return db.query(`
    SELECT ${CAMPOS_ITEM_PLANO} FROM itens_plano_investimento
    WHERE cd_item_plano = :cd_item_plano
  `).get({ ":cd_item_plano": cd_item_plano })
}

function existeAtivo(tabela: string, coluna: string, codigo: number) {
  return db.query(`SELECT 1 FROM ${tabela} WHERE ${coluna} = :codigo AND ativo = 'S'`)
    .get({ ":codigo": codigo })
}

export async function createItemPlano(c: Context) {
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const body = await c.req.json()

  if (!existeAtivo("planos_investimento", "cd_plano_investimento", body.cd_plano_investimento))
    return c.json({ erro: "plano não encontrado ou inativo" }, 404)

  if (!existeAtivo("centros_custo", "cd_centro_custo", body.cd_centro_custo))
    return c.json({ erro: "centro de custo não encontrado ou inativo" }, 404)

  if (!existeAtivo("itens", "cd_item", body.cd_item))
    return c.json({ erro: "item não encontrado ou inativo" }, 404)

  const duplicado = db.query(`
    SELECT 1 FROM itens_plano_investimento
    WHERE cd_plano_investimento = :cd_plano
      AND cd_centro_custo = :cd_centro
      AND cd_item = :cd_item
  `).get({
    ":cd_plano" : body.cd_plano_investimento,
    ":cd_centro": body.cd_centro_custo,
    ":cd_item"  : body.cd_item
  })
  if (duplicado)
    return c.json({ erro: "item já cadastrado para este plano e centro de custo" }, 409)

  const data = db.query(`
    INSERT INTO itens_plano_investimento
      (cd_plano_investimento, cd_centro_custo, cd_item, qtd_total, qtd_disponivel, qtd_entregue, usuario_criacao)
    VALUES
      (:cd_plano, :cd_centro, :cd_item, :qtd_total, :qtd_total, 0, :usuario_criacao)
    RETURNING ${CAMPOS_ITEM_PLANO}
  `).get({
    ":cd_plano"       : body.cd_plano_investimento,
    ":cd_centro"      : body.cd_centro_custo,
    ":cd_item"        : body.cd_item,
    ":qtd_total"      : body.qtd_total,
    ":usuario_criacao": usuario.cd_usuario
  })

  return c.json(data, 201)
}

export function getItensPlano(c: Context) {

  const cd_plano  = c.req.query("cd_plano")
  const cd_centro = c.req.query("cd_centro_custo")

  const data = db.query(`
    SELECT ${CAMPOS_ITEM_PLANO} FROM itens_plano_investimento
    WHERE (:cd_plano IS NULL OR cd_plano_investimento = :cd_plano)
      AND (:cd_centro IS NULL OR cd_centro_custo = :cd_centro)
    ORDER BY cd_item_plano
  `).all({
    ":cd_plano" : cd_plano ? Number(cd_plano) : null,
    ":cd_centro": cd_centro ? Number(cd_centro) : null
  })

  return c.json(data)
}

export function getItemPlano(c: Context) {
  const cd_item_plano = lerCdItemPlano(c)
  if (!cd_item_plano) return c.json({ erro: "cd_item_plano inválido" }, 400)

  const data = buscarItemPlano(cd_item_plano)
  if (!data) return c.json({ erro: "item do plano não encontrado" }, 404)

  return c.json(data)
}

export async function updateItemPlano(c: Context) {
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const cd_item_plano = lerCdItemPlano(c)
  if (!cd_item_plano) return c.json({ erro: "cd_item_plano inválido" }, 400)

  const atual = buscarItemPlano(cd_item_plano)
  if (!atual) return c.json({ erro: "item do plano não encontrado" }, 404)

  const body = await c.req.json()

  if (body.qtd_total < atual.qtd_entregue)
    return c.json({ erro: `qtd_total não pode ser menor que a quantidade já entregue (${atual.qtd_entregue})` }, 400)

  const data = db.query(`
    UPDATE itens_plano_investimento SET
      qtd_total           = :qtd_total,
      qtd_disponivel      = :qtd_total - qtd_entregue,
      usuario_modificacao = :usuario_modificacao,
      dt_modificacao      = CURRENT_TIMESTAMP
    WHERE cd_item_plano = :cd_item_plano
    RETURNING ${CAMPOS_ITEM_PLANO}
  `).get({
    ":cd_item_plano"      : cd_item_plano,
    ":qtd_total"          : body.qtd_total,
    ":usuario_modificacao": usuario.cd_usuario
  })

  return c.json(data)
}

export function deleteItemPlano(c: Context) {
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const cd_item_plano = lerCdItemPlano(c)
  if (!cd_item_plano) return c.json({ erro: "cd_item_plano inválido" }, 400)

  if (!buscarItemPlano(cd_item_plano))
    return c.json({ erro: "item do plano não encontrado" }, 404)

  let data: any
  try {
    data = db.query(`
      DELETE FROM itens_plano_investimento WHERE cd_item_plano = :cd_item_plano
      RETURNING ${CAMPOS_ITEM_PLANO}
    `).get({ ":cd_item_plano": cd_item_plano })
  } catch (e: any) {
    
    if (String(e?.code).startsWith("SQLITE_CONSTRAINT"))
      return c.json({ erro: "item do plano possui entregas vinculadas e não pode ser apagado" }, 409)
    throw e
  }

  return c.json({ msg: "item do plano apagado", item: data })
}