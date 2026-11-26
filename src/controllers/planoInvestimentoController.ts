import type { Context } from "hono"
import { db } from "../database-connect"
import { usuarioLogado } from "./authController"

const campos_plano = `
  cd_plano_investimento, ds_plano, ano_plano, dt_criacao,
  dt_modificacao, usuario_criacao, ativo
`

function planoExiste(cdPlano: number) {
    if(isNaN(cdPlano)) return false

    const data = db.query(`
        SELECT 1
        FROM plano_investimento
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
        INSERT INTO plano_investimento(ds_plano, ano_plano, usuario_criacao) 
        VALUES (:ds_plano, ano_plano)
        RETURNING ${campos_plano}
    `).get({
        ":ds_plano": ds_plano,
        ":ano_plano": ano_plano,
        ":usuario_criacao": usuario
    })

    return c.json(data, 201)
}

export async function getPlanos(c: Context) {
    const ativo = c.req.query("ativo")

    if (ativo !== undefined && ativo !== "S" && ativo !== "N")
        return c.json({ erro: "ativo deve ser 'S' ou 'N'" }, 400)
        
    const data = db.query(`
        SELECT 
            ${campos_plano}
        FROM planos_investimento    
    `).all({ ":ativo": ativo ?? null })

    return c.json(data, 200)
}

export async function getPlano(c: Context) {
    const body = await c.req.json()

    const cdPlano = body.cd_plano_investimento

    if(!planoExiste(body.cd_plano)) return c.json({ erro: "Código de plano não encontrado" })
    
    const data = db.query(`
        SELECT 
            ${campos_plano}
        FROM planos_investimento
        WHERE cd_plano_investimento = :cd_plano_investimento
    `).get({
        ":cd_plano_investimento": cdPlano
    })

    if(!data) return c.json({ erro: 'Plano com o código informado não encontrado' }, 404)

    return c.json(data, 200)
}

export async function updatePlano(c: Context) {
    const usuario = usuarioLogado(c)
    if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

    const body = await c.req.json()

    const cdPlano = body.cd_plano_investimento

    if(!planoExiste(body.cd_plano)) return c.json({ erro: "Código de plano não encontrado" })

    if(!body.ds_plano && !body.ano_plano && isNaN(body.ano_plano) && !body.ativo && body.ativo !== 'N' && body.ativo !== 'S') 
        return c.json(({ erro: "Dados não informados corretamente" }))

    const data = db.query(`
        UPDATE plano_investimento(
            ds_plano,
            ano_plano,
            dt_modificacao,
            ativo
        ) VALUES(
            :ds_plano,
            :ano_plano,
            CURRENT_TIMESTAMP,
            :ativo
        )
        RETURNING ${campos_plano}
    `).get({
        ":ds_plano"           : body.ds_plano,
        ":ativo"              : body.ativo,
        ":usuario_modificacao": usuario
    })

    return c.json(data, 200)
}

export async function deletePlano(c: Context) {
    const usuario = usuarioLogado(c)
    if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

    const body = await c.req.json()

    if(!planoExiste(body.cd_plano)) return c.json({ erro: "Código de plano não encontrado" })

    const data = db.query(`
        DELETE FROM plano_investimento WHERE cd_plano_investimento = :cd_plano    
    `).get({
        ":cd_plano": body.cd_plano_investimento
    })

    return c.json(data, 200)
}