"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { userByUsername } from "@/lib/db";
import { startSession, endSession } from "@/lib/auth";
import { fakeVerify, verifyPassword } from "@/lib/users";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";

/** Mensagem única para usuário inexistente, senha errada e conta desativada. */
const GENERIC_ERROR = "Usuário ou senha inválidos.";

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return h.get("x-real-ip") ?? "desconhecido";
}

export async function login(prevState: unknown, formData: FormData) {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) return { error: GENERIC_ERROR };

  // Dois limites: por origem (bloqueia varredura) e por conta (bloqueia alvo fixo).
  const ip = await clientIp();
  const byIp = rateLimit(`login:ip:${ip}`, { limit: 10 });
  const byUser = rateLimit(`login:user:${username}`, { limit: 5 });

  if (!byIp.allowed || !byUser.allowed) {
    const wait = Math.max(byIp.retryAfterSeconds, byUser.retryAfterSeconds);
    const minutes = Math.max(1, Math.ceil(wait / 60));
    return {
      error: `Muitas tentativas. Tente novamente em ${minutes} minuto${minutes > 1 ? "s" : ""}.`,
    };
  }

  const user = await userByUsername(username);

  if (!user) {
    await fakeVerify(); // gasta o mesmo tempo de uma verificação real
    return { error: GENERIC_ERROR };
  }

  const ok = await verifyPassword(password, String(user.password_hash));
  if (!ok || user.active === false) {
    return { error: GENERIC_ERROR };
  }

  resetRateLimit(`login:ip:${ip}`);
  resetRateLimit(`login:user:${username}`);

  await startSession(user);
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
