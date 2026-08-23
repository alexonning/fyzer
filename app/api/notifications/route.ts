import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dueStatus, daysUntil, todayISO } from "@/lib/format";
import { movementScope, pendingWithDueDate } from "@/lib/movements";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const scope = await movementScope();
  const rows = await pendingWithDueDate(user);
  const today = todayISO();

  const items = rows
    .map((m) => {
      const status = dueStatus(String(m.due_date), "pending");
      const days = daysUntil(String(m.due_date));
      return {
        id: String(m.id),
        description: String(m.description),
        label:
          status === "overdue"
            ? "Vencida"
            : days === 0
              ? "Vence hoje"
              : `Vence em ${days} ${days === 1 ? "dia" : "dias"}`,
        type: status,
        days,
        value_cents: Number(m.value_cents),
        due_date: String(m.due_date),
        reminder_days: m.reminder_days ? Number(m.reminder_days) : null,
        scope,
      };
    })
    .filter((x) => x.type === "overdue" || (x.days !== null && x.days <= 7))
    .map((x) => ({
      ...x,
      fire:
        x.type === "overdue" ||
        (x.days !== null && x.days <= (x.reminder_days ?? 7)),
    }));

  return NextResponse.json(
    { today, items },
    { headers: { "Cache-Control": "no-store" } }
  );
}
