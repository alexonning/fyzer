/**
 * Configuração exigida em runtime. Em produção nada aqui tem fallback:
 * segredo fraco ou banco ausente derruba o boot em vez de virar brecha.
 */

const isProd = process.env.NODE_ENV === "production";

function required(name: string, devFallback?: string): string {
  const value = process.env[name];
  if (value && value.trim() !== "") return value;
  if (!isProd && devFallback !== undefined) return devFallback;
  throw new Error(
    `Variável de ambiente ${name} não definida. Configure-a antes de iniciar a aplicação.`
  );
}

export function databaseUrl(): string {
  return required(
    "DATABASE_URL",
    "postgresql://gestor:gestor@localhost:5432/gestor_financeiro"
  );
}

export function sessionSecret(): Uint8Array {
  const secret = required("SESSION_SECRET", "dev-secret-nao-use-em-producao-32b");
  if (isProd && secret.length < 32) {
    throw new Error("SESSION_SECRET precisa ter ao menos 32 caracteres em produção.");
  }
  return new TextEncoder().encode(secret);
}

/** Só habilita atalhos de desenvolvimento (seed padrão, dicas de login). */
export const isDevelopment = !isProd;

/** Postgres gerenciado (Render, Neon, etc.) exige TLS; local em Docker, não. */
export function databaseSsl(): false | { rejectUnauthorized: boolean } {
  const url = databaseUrl();
  const local = /@(localhost|127\.0\.0\.1|db|postgres)[:/]/.test(url);
  if (process.env.DATABASE_SSL === "disable" || local) return false;
  return { rejectUnauthorized: false };
}
