"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { query, userById } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can, isAdmin, ALL_PERMISSIONS, type PermissionKey } from "@/lib/permissions";
import { setPermissions } from "@/lib/users";
import { ValidationError, checkbox, oneOf, positiveId } from "@/lib/validate";

export async function setBoxMode(_prevState: unknown, formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user, "configure_box")) return { error: "Você não tem permissão para isso." };

  try {
    const mode = oneOf(formData.get("mode"), ["shared", "individual"] as const, "modo");

    await query(
      `INSERT INTO settings (id, box_mode, updated_at) VALUES (1, $1, now())
       ON CONFLICT (id) DO UPDATE SET box_mode = EXCLUDED.box_mode, updated_at = now()`,
      [mode]
    );

    revalidatePath("/");
    revalidatePath("/configuracoes");
    revalidatePath("/lancamentos");
    revalidatePath("/proximos");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof ValidationError ? e.message : "Não foi possível salvar." };
  }
}

export async function updateMemberPerms(_prevState: unknown, formData: FormData) {
  const admin = await getCurrentUser();
  if (!admin) redirect("/login");
  if (!isAdmin(admin)) return { error: "Apenas administradores alteram permissões." };

  try {
    const targetId = positiveId(formData.get("target_id"), "usuário");
    const target = await userById(targetId);
    if (!target) return { error: "Usuário não encontrado." };
    if (target.role === "admin") {
      return { error: "Administradores já têm acesso total." };
    }

    const perms = {} as Record<PermissionKey, boolean>;
    ALL_PERMISSIONS.forEach((p) => (perms[p] = checkbox(formData.get(p))));

    await setPermissions(targetId, perms);

    revalidatePath("/configuracoes");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof ValidationError ? e.message : "Não foi possível salvar." };
  }
}

/** Preferência do próprio usuário: nunca aceita id vindo do formulário. */
export async function toggleNotifications(_prevState: unknown, formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const enabled = checkbox(formData.get("notify_enabled"));
  await query(
    "UPDATE users SET notify_enabled = $1, updated_at = now() WHERE id = $2",
    [enabled, user.id]
  );

  revalidatePath("/configuracoes");
  revalidatePath("/");
  return { ok: true };
}
