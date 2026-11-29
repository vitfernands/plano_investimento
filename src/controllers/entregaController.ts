import type { Context } from "hono"
import { db } from "../database-connect"
import { usuarioLogado } from "./authController"

const CAMPOS_ENTREGA = `
  cd_entrega, cd_item_plano, qtd_entregue, dt_entregue,
  usuario_entrega, motivo_entrega, tipo_entrega
`

const CAMPOS_ITEM_PLANO = `
  cd_item_plano, cd_plano_investimento, cd_centro_custo, cd_item,
  qtd_total, qtd_disponivel, qtd_entregue,
  usuario_criacao, usuario_modificacao, dt_criacao, dt_modificacao
`

function lerCdItemPlano(c: Context): any {
  const cd_item_plano = Number(c.req.param("cd_item_plano"))
  if (!Number.isInteger(cd_item_plano) || cd_item_plano <= 0) return null
  return cd_item_plano
}

function lerCdEntrega(c: Context): any {
  const cd_entrega = Number(c.req.param("cd_entrega"))
  if (!Number.isInteger(cd_entrega) || cd_entrega <= 0) return null
  return cd_entrega
}

function buscarItemPlano(cd_item_plano: number): any {
  return db.query(`
    SELECT ipi.cd_item_plano, ipi.qtd_total, ipi.qtd_disponivel, ipi.qtd_entregue,
           p.ativo AS plano_ativo
    FROM itens_plano_investimento ipi
    JOIN planos_investimento p ON p.cd_plano_investimento = ipi.cd_plano_investimento
    WHERE ipi.cd_item_plano = :cd_item_plano
  `).get({ ":cd_item_plano": cd_item_plano })
}

const registrarMovimento = db.transaction((
  cd_item_plano: number,
  qtd: number,
  tipo: "ENTREGA" | "REVOGACAO",
  motivo: string | null,
  cd_usuario: number
) => {
  const delta = tipo === "ENTREGA" ? qtd : -qtd

  const entrega = db.query(`
    INSERT INTO entregas_plano (cd_item_plano, qtd_entregue, usuario_entrega, motivo_entrega, tipo_entrega)
    VALUES (:cd_item_plano, :qtd, :usuario_entrega, :motivo, :tipo)
    RETURNING ${CAMPOS_ENTREGA}
  `).get({
    ":cd_item_plano"  : cd_item_plano,
    ":qtd"            : qtd,
    ":usuario_entrega": cd_usuario,
    ":motivo"         : motivo,
    ":tipo"           : tipo
  })

  const item = db.query(`
    UPDATE itens_plano_investimento SET
      qtd_entregue        = qtd_entregue + :delta,
      qtd_disponivel      = qtd_disponivel - :delta,
      usuario_modificacao = :usuario_modificacao,
      dt_modificacao      = CURRENT_TIMESTAMP
    WHERE cd_item_plano = :cd_item_plano
    RETURNING ${CAMPOS_ITEM_PLANO}
  `).get({
    ":cd_item_plano"      : cd_item_plano,
    ":delta"              : delta,
    ":usuario_modificacao": cd_usuario
  })

  return { entrega, item }
})

export async function createEntrega(c: Context) {
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const cd_item_plano = lerCdItemPlano(c)
  if (!cd_item_plano) return c.json({ erro: "cd_item_plano inválido" }, 400)

  const atual = buscarItemPlano(cd_item_plano)
  if (!atual) return c.json({ erro: "item do plano não encontrado" }, 404)

  if (atual.plano_ativo !== "S")
    return c.json({ erro: "plano inativo não aceita entregas" }, 400)

  const body = await c.req.json()

  if (body.qtd_entregue > atual.qtd_disponivel)
    return c.json({ erro: `quantidade maior que a disponível (${atual.qtd_disponivel})` }, 400)

  const data = registrarMovimento(
    cd_item_plano,
    body.qtd_entregue,
    "ENTREGA",
    body.motivo_entrega ?? null,
    usuario.cd_usuario
  )

  return c.json(data, 201)
}

export async function createRevogacao(c: Context) {
  const usuario = usuarioLogado(c)
  if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

  const cd_item_plano = lerCdItemPlano(c)
  if (!cd_item_plano) return c.json({ erro: "cd_item_plano inválido" }, 400)

  const atual = buscarItemPlano(cd_item_plano)
  if (!atual) return c.json({ erro: "item do plano não encontrado" }, 404)

  if (atual.plano_ativo !== "S")
    return c.json({ erro: "plano inativo não aceita revogações" }, 400)

  const body = await c.req.json()

  if (body.qtd_entregue > atual.qtd_entregue)
    return c.json({ erro: `quantidade maior que a já entregue (${atual.qtd_entregue})` }, 400)

  const data = registrarMovimento(
    cd_item_plano,
    body.qtd_entregue,
    "REVOGACAO",
    body.motivo_entrega,
    usuario.cd_usuario
  )

  return c.json(data, 201)
}

export function getEntregas(c: Context) {
  const cd_item_plano = c.req.query("cd_item_plano")
  const tipo          = c.req.query("tipo_entrega")

  if (tipo !== undefined && tipo !== "ENTREGA" && tipo !== "REVOGACAO")
    return c.json({ erro: "tipo_entrega deve ser 'ENTREGA' ou 'REVOGACAO'" }, 400)

  const data = db.query(`
    SELECT ${CAMPOS_ENTREGA} FROM entregas_plano
    WHERE (:cd_item_plano IS NULL OR cd_item_plano = :cd_item_plano)
      AND (:tipo IS NULL OR tipo_entrega = :tipo)
    ORDER BY cd_entrega
  `).all({
    ":cd_item_plano": cd_item_plano ? Number(cd_item_plano) : null,
    ":tipo"         : tipo ?? null
  })

  return c.json(data)
}

export function getEntregasItemPlano(c: Context) {
  const cd_item_plano = lerCdItemPlano(c)
  if (!cd_item_plano) return c.json({ erro: "cd_item_plano inválido" }, 400)

  if (!buscarItemPlano(cd_item_plano))
    return c.json({ erro: "item do plano não encontrado" }, 404)

  const data = db.query(`
    SELECT ${CAMPOS_ENTREGA} FROM entregas_plano
    WHERE cd_item_plano = :cd_item_plano
    ORDER BY cd_entrega
  `).all({ ":cd_item_plano": cd_item_plano })

  return c.json(data)
}

export function getEntrega(c: Context) {
  const cd_entrega = lerCdEntrega(c)
  if (!cd_entrega) return c.json({ erro: "cd_entrega inválido" }, 400)

  const data = db.query(`
    SELECT ${CAMPOS_ENTREGA} FROM entregas_plano WHERE cd_entrega = :cd_entrega
  `).get({ ":cd_entrega": cd_entrega })

  if (!data) return c.json({ erro: "entrega não encontrada" }, 404)

  return c.json(data)
}