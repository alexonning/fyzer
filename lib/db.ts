import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { databaseSsl, databaseUrl } from "./env";
import type { Tag, TagWithUsage } from "./tags";

export type Row = Record<string, unknown>;

const globalForDb = globalThis as unknown as { __appPool?: Pool };

export function getPool(): Pool {
  if (!globalForDb.__appPool) {
    globalForDb.__appPool = new Pool({
      connectionString: databaseUrl(),
      ssl: databaseSsl(),
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    // Um erro em cliente ocioso não deve derrubar o processo.
    globalForDb.__appPool.on("error", (err) => {
      console.error("[db] erro em conexão ociosa:", err.message);
    });
  }
  return globalForDb.__appPool;
}

/** Consulta parametrizada. Sempre use $1, $2… — nunca concatene valores. */
export async function query<T extends QueryResultRow = Row>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await getPool().query<T>(text, params as never[]);
  return result.rows;
}

export async function queryOne<T extends QueryResultRow = Row>(
  text: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await query<T>(text, params);
  return rows[0];
}

export async function transaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function userById(id: number) {
  return queryOne<Row>("SELECT * FROM users WHERE id = $1", [id]);
}

export async function userByUsername(username: string) {
  return queryOne<Row>("SELECT * FROM users WHERE lower(username) = lower($1)", [
    username,
  ]);
}

export async function listUsers() {
  return query<Row>(
    `SELECT id, username, name, role, active, notify_enabled, permissions, created_at
     FROM users ORDER BY role DESC, lower(name) ASC`
  );
}

export async function listTags(): Promise<Tag[]> {
  const rows = await query<{ id: number; name: string }>(
    "SELECT id, name FROM tags ORDER BY lower(name) ASC"
  );
  return rows.map((t) => ({ id: Number(t.id), name: String(t.name) }));
}

export async function listTagsWithUsage(): Promise<TagWithUsage[]> {
  const rows = await query<{ id: number; name: string; movements: string }>(
    `SELECT t.id, t.name, COUNT(mt.movement_id)::text AS movements
       FROM tags t
       LEFT JOIN movement_tags mt ON mt.tag_id = t.id
      GROUP BY t.id, t.name
      ORDER BY lower(t.name) ASC`
  );
  return rows.map((t) => ({
    id: Number(t.id),
    name: String(t.name),
    movements: Number(t.movements),
  }));
}

/**
 * Filtra ids vindos do formulário contra as tags que existem de fato. Deixar a
 * chave estrangeira reclamar funcionaria, mas devolveria erro genérico — e um
 * id inválido não deve derrubar o lançamento inteiro.
 */
export async function existingTagIds(ids: number[]): Promise<number[]> {
  if (ids.length === 0) return [];
  const rows = await query<{ id: number }>(
    "SELECT id FROM tags WHERE id = ANY($1::int[])",
    [ids]
  );
  return rows.map((r) => Number(r.id));
}

export async function getSettings(): Promise<Row> {
  const row = await queryOne<Row>("SELECT * FROM settings WHERE id = 1");
  if (row) return row;
  // Linha de configuração some só se alguém apagar à mão; recria em vez de quebrar.
  return (
    (await queryOne<Row>(
      `INSERT INTO settings (id, box_mode) VALUES (1, 'shared')
       ON CONFLICT (id) DO UPDATE SET box_mode = settings.box_mode
       RETURNING *`
    )) ?? { id: 1, box_mode: "shared", currency: "BRL" }
  );
}
