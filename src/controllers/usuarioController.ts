import type { Context } from "hono"
import { db } from "../database-connect"


export async function createUser(c: Context) {
  const body = await c.req.json()

  // Verificar se o usuário enviou todos os campos obrigatórios

  if (!body.nm_usuario || !body.email || !body.senha) 
    return c.json({ erro: "Usuário, senha e email são obrigatório" }, 400)

  const exists = db.query(`SELECT 1 FROM usuarios WHERE email=:email`).get({":email": body.email})

  // Verificar se o e-mail já está cadastrado
  
  if(exists) return c.json({ erro: 'email já cadastrado' }, 400)

  // Insere o usuário no banco

  const senha_hash = await Bun.password.hash(body.senha)
  const data = db.query(`
    INSERT INTO usuarios(nm_usuario, email, senha_hash)
    VALUES(:nm_usuario, :email, :senha_hash)
    RETURNING cd_usuario, nm_usuario, email, ativo, dt_criacao  
  `).get({
    ":nm_usuario": body.nm_usuario,
    ":email"     : body.email,
    ":senha_hash" : senha_hash
  })
  return c.json(data, 201)
}


export const listAll = (c: Context) => {
  const data = db.query(`
    SELECT cd_usuario, nm_usuario, email, ativo, dt_criacao FROM usuarios
  `).all()
  return c.json(data)
}

export function listOne(c: Context) {
  const cd_usuario = Number(c.req.param("cd_usuario")) // Converte para Number, para evitar o erro de Undefined
  const data = db.query(`
    SELECT cd_usuario, nm_usuario, email, ativo, dt_criacao FROM usuarios
    WHERE cd_usuario=:cd_usuario
  `).get({ ":cd_usuario": cd_usuario })
  if (!data)
    return c.json({ msg: "usuário não encontrado" }, 404)
  return c.json(data)
}

export const deleteOne = (c: Context) => {
  const cd_usuario = Number(c.req.param("cd_usuario"))

  if (!Number.isInteger(cd_usuario) || cd_usuario <= 0)
    return c.json({ erro: "cd_usuario inválido" }, 400)

  // Verificar se o usuário existe antes de apagar

  const exists = db.query(`SELECT 1 FROM usuarios WHERE cd_usuario = :cd_usuario`)
    .get({ ":cd_usuario": cd_usuario })
  if (!exists)
    return c.json({ erro: "usuário não encontrado" }, 404)

  // Apagar o usuário

  let data: any
  try {
    data = db.query(`
      DELETE FROM usuarios WHERE cd_usuario = :cd_usuario
      RETURNING cd_usuario, nm_usuario, email, ativo, dt_criacao
    `).get({ ":cd_usuario": cd_usuario })
  } catch (e: any) {
    // Verificar se o usuário está referenciado em outras tabelas
    if (String(e?.code).startsWith("SQLITE_CONSTRAINT"))
      return c.json({ erro: "usuário possui registros vinculados e não pode ser apagado" }, 409)
    throw e
  }

  if (!data)
    return c.json({ erro: "nenhum usuário foi apagado" }, 500)

  // Validar que o usuário realmente não existe mais no banco

  const stillExists = db.query(`SELECT 1 FROM usuarios WHERE cd_usuario = :cd_usuario`)
    .get({ ":cd_usuario": cd_usuario })
  if (stillExists)
    return c.json({ erro: "falha ao apagar o usuário" }, 500)

  return c.json({ msg: "usuário apagado", usuario: data })
}

export const updateOne = async (c: Context) => {
  const cd_usuario = Number(c.req.param("cd_usuario"))
  const body = await c.req.json()

  if (!Number.isInteger(cd_usuario) || cd_usuario <= 0)
    return c.json({ erro: "cd_usuario inválido" }, 400)

  const exists = db.query(`SELECT 1 FROM usuarios WHERE cd_usuario = :cd_usuario`)
    .get({ ":cd_usuario": cd_usuario })
  if (!exists)
    return c.json({ erro: "usuário não encontrado" }, 404)

  // Verificar se o e-mail já pertence a outro usuário

  if (body.email) {
    const emailEmUso = db.query(`
      SELECT 1 FROM usuarios WHERE email = :email AND cd_usuario <> :cd_usuario
    `).get({ ":email": body.email, ":cd_usuario": cd_usuario })
    if (emailEmUso)
      return c.json({ erro: "email já cadastrado" }, 400)
  }

  const senha_hash = body.senha ? await Bun.password.hash(body.senha) : null

  const data = db.query(`
    UPDATE usuarios SET
      nm_usuario = COALESCE(:nm_usuario, nm_usuario),
      email      = COALESCE(:email, email),
      senha_hash = COALESCE(:senha_hash, senha_hash),
      ativo      = COALESCE(:ativo, ativo)
    WHERE cd_usuario = :cd_usuario
    RETURNING cd_usuario, nm_usuario, email, ativo, dt_criacao
  `).get({
    ":cd_usuario": cd_usuario,
    ":nm_usuario": body.nm_usuario ?? null,
    ":email"     : body.email ?? null,
    ":senha_hash": senha_hash,
    ":ativo"     : body.ativo ?? null
  })

  if (!data)
    return c.json({ erro: "nenhum usuário foi atualizado" }, 500)

  return c.json(data)
}
