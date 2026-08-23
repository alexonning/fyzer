import process from "node:process";
for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {}
}

import { rateLimit, resetRateLimit } from "../lib/rate-limit";
import { canTouchMovement } from "../lib/movements";
import { can, isAdmin } from "../lib/permissions";
import { ValidationError, isoDate, category, password, positiveId } from "../lib/validate";
import { getPool, query, userByUsername } from "../lib/db";

let failures = 0;
function check(name: string, condition: boolean) {
  console.log(`${condition ? "PASS" : "FALHOU"}  ${name}`);
  if (!condition) failures++;
}
function throws(name: string, fn: () => unknown) {
  try {
    fn();
    check(name, false);
  } catch (e) {
    check(name, e instanceof ValidationError);
  }
}

async function main() {
  // --- rate limit ---
  resetRateLimit("teste");
  const results = Array.from({ length: 6 }, () => rateLimit("teste", { limit: 5 }));
  check("rate limit: 5 tentativas passam", results.slice(0, 5).every((r) => r.allowed));
  check("rate limit: 6a tentativa bloqueada", results[5].allowed === false);
  check("rate limit: informa espera", results[5].retryAfterSeconds > 0);
  resetRateLimit("teste");
  check("rate limit: reset libera", rateLimit("teste", { limit: 5 }).allowed);

  // --- validação ---
  throws("validação: data fora do formato ISO", () => isoDate("31/12/2026", "a data"));
  throws("validação: data inexistente (30/02)", () => isoDate("2026-02-30", "a data"));
  throws("validação: categoria arbitrária", () => category("<script>"));
  throws("validação: senha curta", () => password("123"));
  throws("validação: id não numérico", () => positiveId("1 OR 1=1"));
  check("validação: data ISO válida passa", isoDate("2026-08-22", "a data") === "2026-08-22");

  // --- autorização por posse ---
  const admin = await userByUsername("admin");
  const membro = await userByUsername("membro");
  if (!admin || !membro) throw new Error("usuários de teste ausentes");

  const doAdmin = { id: admin.id, user_id: admin.id } as Record<string, unknown>;

  const [{ box_mode: originalMode }] = await query<{ box_mode: string }>(
    "SELECT box_mode FROM settings WHERE id = 1"
  );

  await query("UPDATE settings SET box_mode = 'individual' WHERE id = 1");
  check(
    "caixa individual: membro NÃO altera lançamento alheio",
    (await canTouchMovement(membro, doAdmin)) === false
  );
  check(
    "caixa individual: membro altera o próprio",
    (await canTouchMovement(membro, { user_id: membro.id })) === true
  );
  check(
    "caixa individual: admin alcança qualquer um",
    (await canTouchMovement(admin, { user_id: membro.id })) === true
  );

  await query("UPDATE settings SET box_mode = 'shared' WHERE id = 1");
  check(
    "caixa compartilhado: membro alcança o lançamento do outro",
    (await canTouchMovement(membro, doAdmin)) === true
  );

  // --- permissões ---
  check("permissão: admin sempre pode", can(admin, "configure_box"));
  check("permissão: membro sem configure_box", can(membro, "configure_box") === false);
  check("permissão: membro com manage_movements", can(membro, "manage_movements"));
  check(
    "permissão: usuário inativo perde tudo",
    can({ ...membro, active: false }, "manage_movements") === false
  );
  check("permissão: isAdmin ignora inativo", isAdmin({ ...admin, active: false }) === false);
  check("permissão: sessão nula não pode nada", can(null, "manage_movements") === false);

  // devolve a configuração como estava antes do teste
  await query("UPDATE settings SET box_mode = $1 WHERE id = 1", [originalMode]);

  await getPool().end();
  console.log(failures === 0 ? "\nTodos os testes passaram." : `\n${failures} falha(s).`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
