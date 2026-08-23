import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { userById, type Row } from "./db";
import { sessionSecret } from "./env";

const COOKIE = "gf_session";
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

type SessionClaims = { uid: number; tv: number };

export async function signToken(claims: SessionClaims) {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(sessionSecret());
}

export async function verifyToken(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), {
      algorithms: ["HS256"],
    });
    const uid = Number(payload.uid);
    const tv = Number(payload.tv ?? 0);
    if (!Number.isInteger(uid) || uid <= 0) return null;
    return { uid, tv };
  } catch {
    return null;
  }
}

/**
 * Usuário da sessão. Só retorna quem ainda existe, está ativo e cuja sessão não
 * foi invalidada (troca de senha, desativação e exclusão sobem token_version).
 */
export async function getCurrentUser(): Promise<Row | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;

  const claims = await verifyToken(token);
  if (!claims) return null;

  const user = await userById(claims.uid);
  if (!user) return null;
  if (user.active === false) return null;
  if (Number(user.token_version ?? 0) !== claims.tv) return null;

  return user;
}

export async function startSession(user: Row) {
  const token = await signToken({
    uid: Number(user.id),
    tv: Number(user.token_version ?? 0),
  });
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_SECONDS,
    path: "/",
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(COOKIE);
}

/** Atalho para actions: garante sessão ou explode com 401 lógico. */
export async function requireUser(): Promise<Row | null> {
  return getCurrentUser();
}

export { COOKIE };
