import type { Context } from "hono"
import { db } from "../database-connect"
import { usuarioLogado } from "./authController"

const campos_plano = `
  cd_plano_investimento, ds_plano, ano_plano, dt_criacao,
  dt_modificacao, usuario_criacao, usuario_modificacao, ativo
`

function planoExiste(cdPlano: number) {
    if(isNaN(cdPlano)) return false

    const data = db.query(`
        SELECT 1
        FROM planos_investimento
        WHERE cd_plano_investimento = :cd_plano    
    `).get({
        ":cd_plano": cdPlano
    })

    if(data) return true
    return false
}

export async function createPlano(c: Context) {
    const usuario = usuarioLogado(c)
    if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

    const body = await c.req.json()

    const ds_plano  = body.ds_plano
    const ano_plano = body.ano_plano

    if(!ds_plano) return c.json({ erro: "Descrição do plano deve ser informada" }, 400)
    
    if(!ano_plano || isNaN(ano_plano)) return c.json({ erro: "Ano do plano deve ser informado" }, 400)

    const data = db.query(`
        INSERT INTO planos_investimento(ds_plano, ano_plano, usuario_criacao) 
        VALUES (:ds_plano, :ano_plano, :usuario_criacao)
        RETURNING ${campos_plano}
    `).get({
        ":ds_plano": ds_plano,
        ":ano_plano": ano_plano,
        ":usuario_criacao": usuario.cd_usuario
    })

    return c.json(data, 201)
}

export function getPlanos(c: Context) {
    const ativo = c.req.query("ativo")

    if (ativo !== undefined && ativo !== "S" && ativo !== "N")
        return c.json({ erro: "ativo deve ser 'S' ou 'N'" }, 400)
        
    const data = db.query(`
        SELECT 
            ${campos_plano}
        FROM planos_investimento
        WHERE (:ativo IS NULL OR ativo = :ativo)
    `).all({ ":ativo": ativo ?? null })

    return c.json(data, 200)
}

export function getPlano(c: Context) {
    const cdPlano = Number(c.req.param("cd_plano"))

    if(!planoExiste(cdPlano)) return c.json({ erro: "Código de plano não encontrado" }, 404)
    
    const data = db.query(`
        SELECT 
            ${campos_plano}
        FROM planos_investimento
        WHERE cd_plano_investimento = :cd_plano_investimento
    `).get({
        ":cd_plano_investimento": cdPlano
    })

    return c.json(data, 200)
}

export async function updatePlano(c: Context) {
    const usuario = usuarioLogado(c)
    if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

    const cdPlano = Number(c.req.param("cd_plano"))

    if(!planoExiste(cdPlano)) return c.json({ erro: "Código de plano não encontrado" }, 404)

    const body = await c.req.json()

    if(!body.ds_plano && !body.ano_plano && !body.ativo) 
        return c.json({ erro: "informe ds_plano, ano_plano e/ou ativo para atualizar" }, 400)

    const data = db.query(`
        UPDATE planos_investimento SET
            ds_plano            = COALESCE(:ds_plano, ds_plano),
            ano_plano           = COALESCE(:ano_plano, ano_plano),
            ativo               = COALESCE(:ativo, ativo),
            usuario_modificacao = :usuario_modificacao,
            dt_modificacao      = CURRENT_TIMESTAMP
        WHERE cd_plano_investimento = :cd_plano
        RETURNING ${campos_plano}
    `).get({
        ":cd_plano"           : cdPlano,
        ":ds_plano"           : body.ds_plano ?? null,
        ":ano_plano"          : body.ano_plano ?? null,
        ":ativo"              : body.ativo ?? null,
        ":usuario_modificacao": usuario.cd_usuario
    })

    return c.json(data, 200)
}

export function deletePlano(c: Context) {
    const usuario = usuarioLogado(c)
    if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

    const cdPlano = Number(c.req.param("cd_plano"))

    if(!planoExiste(cdPlano)) return c.json({ erro: "Código de plano não encontrado" }, 404)

    // Inativa o plano (igual ao item), pois ele pode ter itens vinculados
    const data = db.query(`
        UPDATE planos_investimento SET
            ativo               = 'N',
            usuario_modificacao = :usuario_modificacao,
            dt_modificacao      = CURRENT_TIMESTAMP
        WHERE cd_plano_investimento = :cd_plano
        RETURNING ${campos_plano}
    `).get({
        ":cd_plano"           : cdPlano,
        ":usuario_modificacao": usuario.cd_usuario
    })

    return c.json({ msg: "plano inativado", plano: data }, 200)
}