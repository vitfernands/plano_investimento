import { Database } from "bun:sqlite"

const db = new Database("database.sqlite")

db.run(`PRAGMA foreign_keys = ON;`);

db.run(`
  CREATE TABLE IF NOT EXISTS usuarios (
    cd_usuario   INTEGER PRIMARY KEY AUTOINCREMENT,
    nm_usuario   TEXT    NOT NULL,
    email        TEXT    NOT NULL UNIQUE,
    senha_hash   TEXT    NOT NULL,
    ativo        INTEGER NOT NULL DEFAULT 'S' CHECK (ativo IN ('S', 'N')),
    dt_criacao   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.run(`
  CREATE TABLE IF NOT EXISTS itens (
    cd_item                INTEGER PRIMARY KEY AUTOINCREMENT,
    ds_item                TEXT    NOT NULL,
    dt_criacao             TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    dt_modificacao         TEXT,
    usuario_criacao        INTEGER NOT NULL REFERENCES usuarios (cd_usuario),
    usuario_modificacao    INTEGER REFERENCES usuarios (cd_usuario),
    ativo                  INTEGER NOT NULL DEFAULT 'S' CHECK (ativo IN ('S', 'N'))
  );
`);

db.run(`
  CREATE TABLE IF NOT EXISTS planos_investimento (
    cd_plano_investimento  INTEGER PRIMARY KEY AUTOINCREMENT,
    ds_plano               TEXT    NOT NULL,
    ano_plano              INTEGER NOT NULL,
    dt_criacao             TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    dt_modificacao         TEXT,
    usuario_criacao        INTEGER NOT NULL REFERENCES usuarios (cd_usuario),
    usuario_modificacao    INTEGER REFERENCES usuarios (cd_usuario),
    ativo                  INTEGER NOT NULL DEFAULT 'S' CHECK (ativo IN ('S', 'N'))
  );
`);

db.run(`
  CREATE TABLE IF NOT EXISTS centros_custo (
    cd_centro_custo        INTEGER PRIMARY KEY AUTOINCREMENT,
    ds_centro_custo        TEXT    NOT NULL,
    dt_criacao             TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    dt_modificacao         TEXT,
    usuario_criacao        INTEGER NOT NULL REFERENCES usuarios (cd_usuario),
    usuario_modificacao    INTEGER REFERENCES usuarios (cd_usuario),
    ativo                  INTEGER NOT NULL DEFAULT 'S' CHECK (ativo IN ('S', 'N'))
  );
`);

db.run(`
  CREATE TABLE IF NOT EXISTS itens_plano_investimento (
    cd_item_plano          INTEGER PRIMARY KEY AUTOINCREMENT,
    cd_centro_custo        INTEGER NOT NULL REFERENCES centros_custo (cd_centro_custo),
    cd_plano_investimento  INTEGER NOT NULL REFERENCES planos_investimento (cd_plano_investimento),
    cd_item                INTEGER NOT NULL REFERENCES itens (cd_item),
    qtd_total              INTEGER NOT NULL,
    qtd_disponivel         INTEGER NOT NULL,
    qtd_entregue           INTEGER NOT NULL DEFAULT 0,
    usuario_criacao        INTEGER NOT NULL REFERENCES usuarios (cd_usuario),
    usuario_modificacao    INTEGER REFERENCES usuarios (cd_usuario),
    dt_criacao             TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    dt_modificacao         TEXT,

    UNIQUE (cd_plano_investimento, cd_centro_custo, cd_item),
    CHECK (qtd_entregue + qtd_disponivel = qtd_total)
  );
`);

db.run(`
  CREATE TABLE IF NOT EXISTS entregas_plano (
    cd_entrega             INTEGER PRIMARY KEY AUTOINCREMENT,
    cd_item_plano          INTEGER NOT NULL REFERENCES itens_plano_investimento (cd_item_plano),
    qtd_entregue           INTEGER NOT NULL CHECK (qtd_entregue > 0),
    dt_entregue            TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario_entrega        INTEGER NOT NULL REFERENCES usuarios (cd_usuario),
    motivo_entrega         TEXT,
    tipo_entrega           TEXT    NOT NULL CHECK (tipo_entrega IN ('ENTREGA', 'REVOGACAO'))
  );
`);

db.run(`CREATE INDEX IF NOT EXISTS idx_ipi_plano       ON itens_plano_investimento (cd_plano_investimento);`);
db.run(`CREATE INDEX IF NOT EXISTS idx_ipi_centro      ON itens_plano_investimento (cd_centro_custo);`);
db.run(`CREATE INDEX IF NOT EXISTS idx_ipi_item        ON itens_plano_investimento (cd_item);`);
db.run(`CREATE INDEX IF NOT EXISTS idx_entregas_item   ON entregas_plano (cd_item_plano);`);

export { db }