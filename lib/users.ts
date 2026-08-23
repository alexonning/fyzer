import bcrypt from "bcryptjs";
import { query, queryOne, transaction, type Row } from "./db";
import { ALL_PERMISSIONS, type PermissionKey } from "./permissions";

const BCRYPT_ROUNDS = 12;

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

/**
 * Comparação falsa para quando o usuário não existe: mantém o tempo de resposta
 * parecido e evita descobrir contas válidas pelo cronômetro.
 */
let dummyHash: string | null = null;
export async function fakeVerify() {
  dummyHash ??= await bcrypt.hash("usuario-inexistente", BCRYPT_ROUNDS);
  await bcrypt.compare("senha-inexistente", dummyHash).catch(() => false);
}

export async function countAdmins(): Promise<number> {
  const row = await queryOne<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM users WHERE role = 'admin' AND active = TRUE"
  );
  return Number(row?.count ?? 0);
}

export async function createUser(input: {
  username: string;
  name: string;
  password: string;
  role: "admin" | "member";
  permissions?: Partial<Record<PermissionKey, boolean>>;
}) {
  const perms: Record<string, boolean> = {};
  ALL_PERMISSIONS.forEach((p) => (perms[p] = input.permissions?.[p] === true));

  return queryOne<Row>(
    `INSERT INTO users (username, name, password_hash, role, permissions)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     RETURNING id, username, name, role, active`,
    [
      input.username,
      input.name,
      await hashPassword(input.password),
      input.role,
      JSON.stringify(input.role === "admin" ? {} : perms),
    ]
  );
}

export async function setPermissions(
  userId: number,
  perms: Record<PermissionKey, boolean>
) {
  await query(
    `UPDATE users SET permissions = $1::jsonb, updated_at = now()
     WHERE id = $2 AND role <> 'admin'`,
    [JSON.stringify(perms), userId]
  );
}

/** Troca de senha encerra as sessões abertas daquele usuário. */
export async function changePassword(userId: number, newPassword: string) {
  await query(
    `UPDATE users
        SET password_hash = $1, token_version = token_version + 1, updated_at = now()
      WHERE id = $2`,
    [await hashPassword(newPassword), userId]
  );
}

export async function setActive(userId: number, active: boolean) {
  await query(
    `UPDATE users
        SET active = $1,
            token_version = CASE WHEN $1 THEN token_version ELSE token_version + 1 END,
            updated_at = now()
      WHERE id = $2`,
    [active, userId]
  );
}

export async function setRole(userId: number, role: "admin" | "member") {
  await transaction(async (client) => {
    await client.query(
      `UPDATE users
          SET role = $1,
              permissions = CASE WHEN $1 = 'admin' THEN '{}'::jsonb ELSE permissions END,
              token_version = token_version + 1,
              updated_at = now()
        WHERE id = $2`,
      [role, userId]
    );
    const { rows } = await client.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM users WHERE role = 'admin' AND active = TRUE"
    );
    if (Number(rows[0]?.count ?? 0) === 0) {
      throw new Error("A conta precisa de pelo menos um administrador ativo.");
    }
  });
}

/** Exclui o usuário; os lançamentos dele vão junto (ON DELETE CASCADE). */
export async function deleteUser(userId: number) {
  await query("DELETE FROM users WHERE id = $1", [userId]);
}

export async function movementCountFor(userId: number): Promise<number> {
  const row = await queryOne<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM movements WHERE user_id = $1",
    [userId]
  );
  return Number(row?.count ?? 0);
}
