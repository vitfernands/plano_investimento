import type { Context } from "hono"
import { db } from "../database-connect"
import { usuarioLogado } from "./authController"

const campos_centro = `
    cd_centro_custo, ds_centro_custo, usuario_criacao,
    usuario_modificacao, dt_criacao, dt_modificacao, ativo
`

function centroCustoExiste(cd_centro: number) {
    if(isNaN(cd_centro)) return false

    const data = db.query(`
        SELECT 1 
        FROM centros_custo
        WHERE cd_centro_custo = :cd_centro    
    `).get({
        ":cd_centro": cd_centro
    })

    if(data) return true
    return false
}

export async function createCentro(c: Context) {
    const usuario = usuarioLogado(c)
    if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

    const body = await c.req.json()

    if(!body.ds_centro_custo) return c.json({ erro: "Descrição do centro de custo precisa ser informada" }, 400)

    const data = db.query(`
        INSERT INTO centros_custo(ds_centro_custo, usuario_criacao)
        VALUES(:ds_centro_custo, :usuario_criacao)
        RETURNING ${campos_centro}
    `).get({
        ":ds_centro_custo": body.ds_centro_custo,
        ":usuario_criacao": usuario.cd_usuario
    })

    return c.json(data, 201)
}

export function getCentrosCusto(c: Context) {
    const data = db.query(`
        SELECT ${campos_centro}
        FROM centros_custo    
    `).all()

    return c.json(data, 200)
}

export function getCentroCusto(c:Context) {
    const cd_centro_custo = Number(c.req.param("cd_centro_custo"))

    if(!centroCustoExiste(cd_centro_custo))
        return c.json({ erro: "Centro de custo não encontrado" }, 404)

    const data = db.query(`
        SELECT ${campos_centro}
        FROM centros_custo
        WHERE cd_centro_custo = :cd_centro_custo    
    `).get({
        ":cd_centro_custo": cd_centro_custo
    })

    return c.json(data, 200)
}

export async function updateCentroCusto(c: Context) {
    const usuario = usuarioLogado(c)
    if (!usuario) return c.json({ erro: "usuário não logado" }, 401)

    const cd_centro_custo = Number(c.req.param("cd_centro_custo"))

    if(!centroCustoExiste(cd_centro_custo))
        return c.json({ erro: "Centro de custo não encontrado" }, 404)

    const body = await c.req.json()

    if(!body.ds_centro_custo && !body.ativo)
        return c.json({ erro: "informe ds_centro_custo e/ou ativo para atualizar" }, 400)

    const data = db.query(`
        UPDATE centros_custo SET
            ds_centro_custo     = COALESCE(:ds_centro_custo, ds_centro_custo),
            ativo               = COALESCE(:ativo, ativo),
            usuario_modificacao = :usuario_modificacao,
            dt_modificacao      = CURRENT_TIMESTAMP
        WHERE cd_centro_custo = :cd_centro_custo
        RETURNING ${campos_centro}
    `).get({
        ":cd_centro_custo"    : cd_centro_custo,
        ":ds_centro_custo"    : body.ds_centro_custo ?? null,
        ":ativo"              : body.ativo ?? null,
        ":usuario_modificacao": usuario.cd_usuario
    })

    return c.json(data, 200)
}