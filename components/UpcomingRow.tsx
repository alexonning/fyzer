"use client";

import { Check } from "lucide-react";
import { formatBRL, formatDate, daysUntil } from "@/lib/format";
import { updateStatus } from "@/app/actions/movements";

function whenLabel(due: string) {
  const d = daysUntil(due);
  if (d === null) return "";
  if (d < 0) return `${Math.abs(d)} d atrás`;
  if (d === 0) return "hoje";
  if (d === 1) return "amanhã";
  return `em ${d} d`;
}

export default function UpcomingRow({
  m,
  canEdit,
  showOwner,
}: {
  m: Record<string, unknown>;
  canEdit: boolean;
  showOwner: boolean;
}) {
  const ds = String(m._ds);
  const due = String(m.due_date);
  const tone =
    ds === "overdue" ? "var(--red)" : ds === "soon" ? "var(--amber)" : "var(--green)";

  return (
    <article className="card card-hover flex items-stretch gap-0 overflow-hidden">
      {/* Faixa lateral no lugar do ícone circular: lê como urgência, não como enfeite */}
      <span aria-hidden="true" className="w-1 shrink-0" style={{ background: tone }} />

      <div className="flex-1 min-w-0 flex items-center gap-3.5 px-4 py-3.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-[0.9375rem] truncate tracking-[-0.01em]">
              {String(m.description)}
            </h3>
            <span className="chip shrink-0 num" style={{ background: "var(--accent-soft)", color: tone }}>
              {whenLabel(due)}
            </span>
          </div>
          <p className="t-meta truncate">
            {String(m.category)}
            {showOwner && ` · ${String(m.owner_name ?? "")}`}
            {" · "}
            <span className="num text-[0.75rem]">venc. {formatDate(due)}</span>
            {m.reminder_days ? (
              <>
                {" · aviso "}
                <span className="num text-[0.75rem]">{String(m.reminder_days)} d antes</span>
              </>
            ) : null}
          </p>
        </div>

        <p className="num text-[0.9375rem] font-medium shrink-0">
          {formatBRL(Number(m.value_cents))}
        </p>

        {canEdit && (
          <form action={updateStatus} className="shrink-0">
            <input type="hidden" name="id" value={String(m.id)} />
            <input type="hidden" name="status" value="paid" />
            <button className="btn btn-ghost !py-1.5 !px-2.5 !text-[0.75rem]" title="Marcar como pago">
              <Check size={14} strokeWidth={2} />
              Pago
            </button>
          </form>
        )}
      </div>
    </article>
  );
}
