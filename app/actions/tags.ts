"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { query, queryOne } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/permissions";
import { ValidationError, positiveId, tagName } from "@/lib/validate";

/** Violação de índice único no Postgres. */
const UNIQUE_VIOLATION = "23505";

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/lancamentos");
  revalidatePath("/proximos");
  revalidatePath("/configuracoes");
}

/**
 * Só administrador cria e apaga etiquetas: a lista é vocabulário comum do
 * caixa, não preferência individual de quem lança.
 */
export async function createTag(_prevState: unknown, formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) return { error: "Apenas administradores criam tags." };

  try {
    const name = tagName(formData.get("name"));

    await query("INSERT INTO tags (name) VALUES ($1)", [name]);

    revalidateAll();
    return { ok: true };
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Já existe uma tag com esse nome." };
    return { error: asMessage(e) };
  }
}

export async function deleteTag(_prevState: unknown, formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) return { error: "Apenas administradores apagam tags." };

  try {
    const id = positiveId(formData.get("id"), "tag");

    const tag = await queryOne<{ id: number }>("SELECT id FROM tags WHERE id = $1", [id]);
    if (!tag) return { error: "Tag não encontrada." };

    // O vínculo em movement_tags cai junto por ON DELETE CASCADE; os
    // lançamentos em si ficam intactos, apenas sem a etiqueta.
    await query("DELETE FROM tags WHERE id = $1", [id]);

    revalidateAll();
    return { ok: true };
  } catch (e) {
    return { error: asMessage(e) };
  }
}

function isUniqueViolation(e: unknown): boolean {
  return !!e && typeof e === "object" && "code" in e && e.code === UNIQUE_VIOLATION;
}

function asMessage(e: unknown): string {
  if (e instanceof ValidationError) return e.message;
  console.error("[tags]", e);
  return "Não foi possível salvar. Tente novamente.";
}
