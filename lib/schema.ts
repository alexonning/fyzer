import bcrypt from "bcryptjs";
import { getPool, query, queryOne } from "./db";
import { isDevelopment } from "./env";

/**
 * Schema idempotente. Rodado pelo `npm run db:migrate` (docker-compose e Render
 * chamam antes de subir a aplicação), nunca no caminho de uma requisição.
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  username       TEXT NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9._-]{3,32}$'),
  name           TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')),
  active         BOOLEAN NOT NULL DEFAULT TRUE,
  notify_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  permissions    JSONB NOT NULL DEFAULT '{}'::jsonb,
  token_version  INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS movements (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('income','expense')),
  description   TEXT NOT NULL CHECK (char_length(description) BETWEEN 1 AND 80),
  value_cents   INTEGER NOT NULL CHECK (value_cents > 0 AND value_cents <= 1000000000),
  category      TEXT NOT NULL DEFAULT 'Outros',
  date          TEXT NOT NULL CHECK (date ~ '^\\d{4}-\\d{2}-\\d{2}$'),
  due_date      TEXT CHECK (due_date IS NULL OR due_date ~ '^\\d{4}-\\d{2}-\\d{2}$'),
  status        TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid','pending')),
  recurring     BOOLEAN NOT NULL DEFAULT FALSE,
  recurrence    TEXT CHECK (recurrence IS NULL OR recurrence IN ('monthly','weekly')),
  reminder_days INTEGER CHECK (reminder_days IS NULL OR reminder_days IN (1,2,7)),
  paid_date     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  box_mode   TEXT NOT NULL DEFAULT 'shared' CHECK (box_mode IN ('shared','individual')),
  currency   TEXT NOT NULL DEFAULT 'BRL',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tags (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 24),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Um lançamento pode levar várias tags; apagar a tag só desfaz o vínculo.
CREATE TABLE IF NOT EXISTS movement_tags (
  movement_id INTEGER NOT NULL REFERENCES movements(id) ON DELETE CASCADE,
  tag_id      INTEGER NOT NULL REFERENCES tags(id)      ON DELETE CASCADE,
  PRIMARY KEY (movement_id, tag_id)
);

-- Nomes únicos sem diferenciar maiúsculas: "Casa" e "casa" seriam a mesma tag.
CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_name_lower ON tags (lower(name));

CREATE INDEX IF NOT EXISTS idx_movement_tags_tag ON movement_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_movements_user ON movements(user_id);
CREATE INDEX IF NOT EXISTS idx_movements_due ON movements(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_movements_status ON movements(status);
`;

export const DEFAULT_MEMBER_PERMISSIONS = {
  manage_movements: true,
  edit_delete: true,
  view_reports: true,
  configure_box: false,
};

/** Lock de aplicação: várias instâncias subindo juntas não brigam pelo DDL. */
const MIGRATION_LOCK = 4820711;

export async function migrate() {
  const client = await getPool().connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK]);
    await client.query(SCHEMA);
    await client.query(
      `INSERT INTO settings (id, box_mode) VALUES (1, 'shared')
       ON CONFLICT (id) DO NOTHING`
    );
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK]);
    client.release();
  }
}

/**
 * Cria o administrador inicial. Em produção exige ADMIN_USERNAME/ADMIN_PASSWORD:
 * subir com senha padrão conhecida seria uma porta aberta.
 */
export async function seed() {
  const existingAdmin = await queryOne<{ id: number }>(
    "SELECT id FROM users WHERE role = 'admin' LIMIT 1"
  );

  const username = (process.env.ADMIN_USERNAME ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = (process.env.ADMIN_NAME ?? "Administrador").trim();

  if (existingAdmin) {
    console.log("[seed] administrador já existe, nada a fazer.");
    return;
  }

  if (!username || !password) {
    if (!isDevelopment) {
      throw new Error(
        "Nenhum administrador cadastrado. Defina ADMIN_USERNAME e ADMIN_PASSWORD para criar o primeiro acesso."
      );
    }
    // Desenvolvimento: par conhecido, avisado em alto e bom som.
    await createAdmin("admin", "Administrador", "admin123");
    await createMember("membro", "Membro", "membro123");
    console.warn(
      "[seed] usuários de desenvolvimento criados (admin/admin123, membro/membro123). NÃO use em produção."
    );
    return;
  }

  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD precisa ter ao menos 12 caracteres.");
  }

  await createAdmin(username, name, password);
  console.log(`[seed] administrador "${username}" criado.`);
}

async function createAdmin(username: string, name: string, password: string) {
  await query(
    `INSERT INTO users (username, name, password_hash, role, permissions)
     VALUES ($1, $2, $3, 'admin', '{}'::jsonb)
     ON CONFLICT (username) DO NOTHING`,
    [username, name, await bcrypt.hash(password, 12)]
  );
}

async function createMember(username: string, name: string, password: string) {
  await query(
    `INSERT INTO users (username, name, password_hash, role, permissions)
     VALUES ($1, $2, $3, 'member', $4::jsonb)
     ON CONFLICT (username) DO NOTHING`,
    [
      username,
      name,
      await bcrypt.hash(password, 12),
      JSON.stringify(DEFAULT_MEMBER_PERMISSIONS),
    ]
  );
}
