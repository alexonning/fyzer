"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { userById, userByUsername } from "@/lib/db";
import { getCurrentUser, endSession } from "@/lib/auth";
import { isAdmin, ALL_PERMISSIONS, type PermissionKey } from "@/lib/permissions";
import {
  changePassword,
  countAdmins,
  createUser,
  deleteUser,
  setActive,
  setRole,
  verifyPassword,
} from "@/lib/users";
import {
  ValidationError,
  checkbox,
  oneOf,
  password as validPassword,
  positiveId,
  text,
  username as validUsername,
} from "@/lib/validate";

type Result = { ok?: true; error?: string; message?: string };

function fail(e: unknown, fallback = "Não foi possível concluir."): Result {
  if (e instanceof ValidationError) return { error: e.message };
  if (e instanceof Error && e.message.includes("administrador ativo")) {
    return { error: e.message };
  }
  console.error("[users]", e);
  return { error: fallback };
}

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return isAdmin(user) ? user : null;
}

export async function createUserAction(_prev: unknown, formData: FormData): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Apenas administradores criam usuários." };

  try {
    const username = validUsername(formData.get("username"));
    const name = text(formData.get("name"), "o nome", { max: 80 });
    const pwd = validPassword(formData.get("password"));
    const role = oneOf(formData.get("role"), ["admin", "member"] as const, "perfil");

    if (await userByUsername(username)) {
      return { error: "Já existe um usuário com esse login." };
    }

    const perms = {} as Record<PermissionKey, boolean>;
    ALL_PERMISSIONS.forEach((p) => (perms[p] = checkbox(formData.get(p))));

    await createUser({ username, name, password: pwd, role, permissions: perms });

    revalidatePath("/configuracoes");
    return { ok: true, message: `Usuário ${username} criado.` };
  } catch (e) {
    return fail(e, "Não foi possível criar o usuário.");
  }
}

export async function setUserActiveAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;

  try {
    const targetId = positiveId(formData.get("target_id"), "usuário");
    const active = checkbox(formData.get("active"));

    if (Number(admin.id) === targetId && !active) return; // não se desative sozinho

    const target = await userById(targetId);
    if (!target) return;

    if (!active && target.role === "admin" && (await countAdmins()) <= 1) return;

    await setActive(targetId, active);
    revalidatePath("/configuracoes");
  } catch (e) {
    console.error("[users/setActive]", e);
  }
}

export async function setUserRoleAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;

  try {
    const targetId = positiveId(formData.get("target_id"), "usuário");
    const role = oneOf(formData.get("role"), ["admin", "member"] as const, "perfil");

    if (Number(admin.id) === targetId && role !== "admin") return; // não se rebaixe sozinho

    await setRole(targetId, role);
    revalidatePath("/configuracoes");
  } catch (e) {
    console.error("[users/setRole]", e);
  }
}

export async function resetPasswordAction(_prev: unknown, formData: FormData): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Apenas administradores redefinem senhas." };

  try {
    const targetId = positiveId(formData.get("target_id"), "usuário");
    const pwd = validPassword(formData.get("password"));

    const target = await userById(targetId);
    if (!target) return { error: "Usuário não encontrado." };

    await changePassword(targetId, pwd);
    revalidatePath("/configuracoes");
    return {
      ok: true,
      message: `Senha de ${String(target.username)} redefinida. As sessões abertas foram encerradas.`,
    };
  } catch (e) {
    return fail(e, "Não foi possível redefinir a senha.");
  }
}

export async function deleteUserAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;

  try {
    const targetId = positiveId(formData.get("target_id"), "usuário");
    if (Number(admin.id) === targetId) return; // não exclua a si mesmo

    const target = await userById(targetId);
    if (!target) return;
    if (target.role === "admin" && (await countAdmins()) <= 1) return;

    await deleteUser(targetId);
    revalidatePath("/configuracoes");
    revalidatePath("/");
  } catch (e) {
    console.error("[users/delete]", e);
  }
}

/** Troca da própria senha: exige a senha atual e encerra as outras sessões. */
export async function changeOwnPasswordAction(
  _prev: unknown,
  formData: FormData
): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  try {
    const current = String(formData.get("current_password") ?? "");
    const next = validPassword(formData.get("password"));

    if (!(await verifyPassword(current, String(user.password_hash)))) {
      return { error: "Senha atual incorreta." };
    }
    if (current === next) {
      return { error: "A nova senha precisa ser diferente da atual." };
    }

    await changePassword(Number(user.id), next);
    await endSession();
  } catch (e) {
    return fail(e, "Não foi possível trocar a senha.");
  }

  redirect("/login?senha=alterada");
}
