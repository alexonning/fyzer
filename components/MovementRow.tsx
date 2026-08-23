"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, RotateCcw, Trash2, X } from "lucide-react";
import { formatBRL, formatDate, dueStatus } from "@/lib/format";
import { updateStatus, deleteMovement } from "@/app/actions/movements";
import { tagsOf } from "@/lib/tags";

export type MovementRowData = Record<string, unknown>;

export default function MovementRow({
  m,
  canEdit,
  showOwner,
}: {
  m: MovementRowData;
  canEdit: boolean;
  showOwner: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  const type = String(m.type);
  const status = String(m.status);
  const due = m.due_date ? String(m.due_date) : null;
  const ds = dueStatus(due, status);
  const isIncome = type === "income";
  const tags = tagsOf(m);

  return (
    <article className="card card-hover px-4 py-3.5 flex items-center gap-3.5">
      <span
        aria-hidden="true"
        className={`w-9 h-9 rounded-[9px] flex items-center justify-center shrink-0 ${
          isIncome
            ? "bg-[var(--green-soft)] text-[var(--green)]"
            : "bg-[var(--accent-soft)] text-[var(--fg-sec)]"
        }`}
      >
        {isIncome ? (
          <ArrowDownLeft size={17} strokeWidth={1.75} />
        ) : (
          <ArrowUpRight size={17} strokeWidth={1.75} />
        )}
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-[0.9375rem] truncate tracking-[-0.01em]">
            {String(m.description)}
          </h3>
          {status === "pending" && (
            <span
              className={`chip shrink-0 ${
                ds === "overdue" ? "chip-red" : ds === "soon" ? "chip-amber" : "chip-quiet"
              }`}
            >
              {ds === "overdue" ? "Vencida" : ds === "soon" ? "Vence logo" : "Pendente"}
            </span>
          )}
        </div>
        <p className="t-meta truncate">
          {String(m.category)}
          {showOwner && ` · ${String(m.owner_name ?? "")}`}
          {" · "}
          <span className="num text-[0.75rem]">
            {due ? `venc. ${formatDate(due)}` : formatDate(String(m.date))}
          </span>
        </p>

        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1 mt-1.5">
            {tags.map((tag) => (
              <li key={tag.id}>
                <span className="chip chip-quiet">{tag.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="text-right shrink-0 flex items-center gap-3">
        <p
          className={`num text-[0.9375rem] font-medium ${
            isIncome ? "text-[var(--green)]" : "text-[var(--fg)]"
          }`}
        >
          {isIncome ? "+" : "−"}
          {formatBRL(Number(m.value_cents))}
        </p>

        {canEdit && (
          <div className="flex items-center gap-0.5">
            {confirming ? (
              <>
                <form action={deleteMovement}>
                  <input type="hidden" name="id" value={String(m.id)} />
                  <button
                    className="btn btn-danger !py-1.5 !px-2.5 !text-[0.75rem]"
                    title="Confirmar exclusão"
                  >
                    Excluir
                  </button>
                </form>
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => setConfirming(false)}
                  title="Cancelar"
                  aria-label="Cancelar exclusão"
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
              </>
            ) : (
              <>
                <form action={updateStatus}>
                  <input type="hidden" name="id" value={String(m.id)} />
                  <input
                    type="hidden"
                    name="status"
                    value={status === "pending" ? "paid" : "pending"}
                  />
                  <button
                    className="btn btn-icon"
                    title={status === "pending" ? "Marcar como pago" : "Voltar para pendente"}
                    aria-label={
                      status === "pending" ? "Marcar como pago" : "Voltar para pendente"
                    }
                  >
                    {status === "pending" ? (
                      <Check size={16} strokeWidth={2} className="text-[var(--green)]" />
                    ) : (
                      <RotateCcw size={15} strokeWidth={1.75} className="text-[var(--amber)]" />
                    )}
                  </button>
                </form>
                <button
                  type="button"
                  className="btn btn-icon hover:!text-[var(--red)]"
                  onClick={() => setConfirming(true)}
                  title="Excluir lançamento"
                  aria-label="Excluir lançamento"
                >
                  <Trash2 size={15} strokeWidth={1.75} />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
