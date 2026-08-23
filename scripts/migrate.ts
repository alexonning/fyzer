/**
 * Executa schema + seed e encerra. Chamado por `npm run db:migrate`.
 * Em container a mesma rotina roda no boot (instrumentation.ts).
 */
import process from "node:process";
import { getPool } from "../lib/db";
import { migrate, seed } from "../lib/schema";

// Fora do Next ninguém carrega o .env por nós.
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* arquivo ausente: segue com as variáveis já exportadas */
  }
}

async function main() {
  await migrate();
  console.log("[migrate] schema aplicado.");
  await seed();
  await getPool().end();
}

main().catch((err) => {
  console.error("[migrate] falhou:", err instanceof Error ? err.message : err);
  process.exit(1);
});
