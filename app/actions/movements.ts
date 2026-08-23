"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { existingTagIds, query, transaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { canTouchMovement, getMovement } from "@/lib/movements";
import { parseBRLToCents } from "@/lib/format";
import {
  ValidationError,
  category,
  checkbox,
  isoDate,
  oneOf,
  positiveId,
  reminderDays,
  tagIds,
  text,
} from "@/lib/validate";

const MAX_VALUE_CENTS = 1_000_000_000; // R$ 10.000.000,00

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/lancamentos");
  revalidatePath("/proximos");
}

function asMessage(e: unknown): string {
  if (e instanceof ValidationError) return e.message;
  console.error("[movements]", e);
  return "Não foi possível salvar. Tente novamente.";
}

export async function createMovement(prevState: unknown, formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user, "manage_movements")) {
    return { error: "Você não tem permissão para lançar movimentos." };
  }

  try {
    const type = oneOf(formData.get("type"), ["income", "expense"] as const, "tipo");
    const description = text(formData.get("description"), "uma descrição", { max: 80 });
    const value = parseBRLToCents(String(formData.get("value") ?? ""));
    if (value <= 0) throw new ValidationError("O valor precisa ser maior que zero.");
    if (value > MAX_VALUE_CENTS) throw new ValidationError("Valor acima do limite aceito.");

    const cat = category(formData.get("category"));
    const date = isoDate(formData.get("date"), "a data")!;
    const dueDate = isoDate(formData.get("due_date"), "a data de vencimento", {
      optional: true,
    });
    const keepPending = type === "expense" && checkbox(formData.get("recurring"));
    const reminder = type === "expense" ? reminderDays(formData.get("reminder_days")) : null;

    if (dueDate && dueDate < date) {
      throw new ValidationError("O vencimento não pode ser anterior à data do lançamento.");
    }

    const status = type === "expense" && dueDate && keepPending ? "pending" : "paid";

    // Ids marcados no formulário, já sem repetidos e conferidos contra o banco:
    // uma tag apagada entre abrir e enviar o formulário não invalida o resto.
    const chosenTags = await existingTagIds(tagIds(formData.getAll("tags")));

    // Lançamento e vínculos entram juntos: um erro no meio não deixa o
    // movimento salvo sem as tags que a pessoa escolheu.
    await transaction(async (client) => {
      const inserted = await client.query<{ id: number }>(
        `INSERT INTO movements
           (user_id, type, description, value_cents, category, date, due_date,
            status, recurring, reminder_days, paid_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING id`,
        [
          user.id,
          type,
          description,
          value,
          cat,
          date,
          dueDate,
          status,
          keepPending,
          dueDate ? reminder : null,
          status === "paid" ? new Date() : null,
        ]
      );

      if (chosenTags.length > 0) {
        await client.query(
          `INSERT INTO movement_tags (movement_id, tag_id)
           SELECT $1, unnest($2::int[])
           ON CONFLICT DO NOTHING`,
          [inserted.rows[0].id, chosenTags]
        );
      }
    });

    revalidateAll();
    return { ok: true };
  } catch (e) {
    return { error: asMessage(e) };
  }
}

/**
 * Alterar e excluir passam pela mesma porta: permissão + posse do registro.
 * Checar só a permissão deixaria qualquer id alheio ao alcance de um POST.
 */
async function authorizeMovement(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user, "edit_delete")) return null;

  const id = positiveId(formData.get("id"), "lançamento");
  const movement = await getMovement(id);
  if (!movement) return null;
  if (!(await canTouchMovement(user, movement))) return null;

  return { user, movement, id };
}

export async function updateStatus(formData: FormData) {
  try {
    const ctx = await authorizeMovement(formData);
    if (!ctx) return;

    const status = oneOf(formData.get("status"), ["paid", "pending"] as const, "situação");

    await query(
      `UPDATE movements
          SET status = $1, paid_date = $2, updated_at = now()
        WHERE id = $3`,
      [status, status === "paid" ? new Date() : null, ctx.id]
    );
    revalidateAll();
  } catch (e) {
    console.error("[movements/updateStatus]", e);
  }
}

export async function deleteMovement(formData: FormData) {
  try {
    const ctx = await authorizeMovement(formData);
    if (!ctx) return;

    await query("DELETE FROM movements WHERE id = $1", [ctx.id]);
    revalidateAll();
  } catch (e) {
    console.error("[movements/deleteMovement]", e);
  }
}
