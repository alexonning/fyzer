import { getSettings, query, queryOne, type Row } from "./db";

export type MovementFilters = {
  type?: "income" | "expense";
  status?: "paid" | "pending";
  tagId?: number;
};

export type Scope = "all" | "self";

/**
 * Traz as tags junto do lançamento em uma consulta só: com dezenas de linhas na
 * tela, buscar tag por tag seria um N+1 escondido.
 */
const TAGS_SUBQUERY = `COALESCE(
  (SELECT json_agg(json_build_object('id', t.id, 'name', t.name) ORDER BY lower(t.name))
     FROM movement_tags mt
     JOIN tags t ON t.id = mt.tag_id
    WHERE mt.movement_id = m.id),
  '[]'::json
) AS tags`;

/**
 * No caixa compartilhado tudo soma; no individual cada usuário só enxerga —
 * e só pode alterar — o que é dele. O escopo é decidido aqui e usado tanto na
 * leitura quanto na autorização de escrita.
 */
export async function movementScope(): Promise<Scope> {
  const settings = await getSettings();
  return settings.box_mode === "shared" ? "all" : "self";
}

function whereClause(
  user: Row,
  filters: MovementFilters,
  scope: Scope
): { sql: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (scope === "self") {
    params.push(user.id);
    clauses.push(`m.user_id = $${params.length}`);
  }
  if (filters.type) {
    params.push(filters.type);
    clauses.push(`m.type = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    clauses.push(`m.status = $${params.length}`);
  }
  if (filters.tagId) {
    params.push(filters.tagId);
    clauses.push(
      `EXISTS (SELECT 1 FROM movement_tags mt
                WHERE mt.movement_id = m.id AND mt.tag_id = $${params.length})`
    );
  }

  return {
    sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
}

export async function listMovements(user: Row, filters: MovementFilters = {}) {
  const scope = await movementScope();
  const { sql, params } = whereClause(user, filters, scope);

  return query<Row>(
    `SELECT m.*, u.name AS owner_name, ${TAGS_SUBQUERY}
       FROM movements m
       LEFT JOIN users u ON u.id = m.user_id
       ${sql}
      ORDER BY COALESCE(m.due_date, m.date) DESC, m.id DESC`,
    params
  );
}

export async function getMovement(id: number) {
  return queryOne<Row>("SELECT * FROM movements WHERE id = $1", [id]);
}

/**
 * Autorização por registro. Sem isto, qualquer sessão com edit_delete poderia
 * alterar um id arbitrário — inclusive de outro usuário no caixa individual.
 */
export async function canTouchMovement(user: Row, movement: Row): Promise<boolean> {
  if (user.role === "admin") return true;
  const scope = await movementScope();
  if (scope === "all") return true;
  return Number(movement.user_id) === Number(user.id);
}

export async function summary(user: Row) {
  const scope = await movementScope();
  const params: unknown[] = scope === "self" ? [user.id] : [];
  const ownerClause = scope === "self" ? "WHERE user_id = $1" : "";

  const totals = await queryOne<Row>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income'  THEN value_cents ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN value_cents ELSE 0 END), 0) AS outcome,
       COALESCE(SUM(CASE WHEN type = 'expense' AND status = 'pending'
                         THEN value_cents ELSE 0 END), 0) AS pending
     FROM movements ${ownerClause}`,
    params
  );

  const income = Number(totals?.income ?? 0);
  const outcome = Number(totals?.outcome ?? 0);

  return {
    balance: income - outcome,
    income,
    outcome,
    pendingExpense: Number(totals?.pending ?? 0),
  };
}

/** Despesas pendentes vencidas ou a vencer, para o painel de avisos. */
export async function pendingWithDueDate(user: Row) {
  const scope = await movementScope();
  const params: unknown[] = scope === "self" ? [user.id] : [];
  const ownerClause = scope === "self" ? "AND m.user_id = $1" : "";

  return query<Row>(
    `SELECT m.*, u.name AS owner_name, ${TAGS_SUBQUERY}
       FROM movements m
       LEFT JOIN users u ON u.id = m.user_id
      WHERE m.status = 'pending'
        AND m.type = 'expense'
        AND m.due_date IS NOT NULL
        ${ownerClause}
      ORDER BY m.due_date ASC`,
    params
  );
}
