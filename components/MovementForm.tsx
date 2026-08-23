"use client";

import { useState, useActionState } from "react";
import { Plus, Minus } from "lucide-react";
import { createMovement } from "@/app/actions/movements";
import { CATEGORIES, REMINDER_OPTIONS } from "@/lib/constants";
import { todayISO } from "@/lib/format";
import { MAX_TAGS_PER_MOVEMENT } from "@/lib/validate";
import type { Tag } from "@/lib/tags";

export default function MovementForm({
  canManage,
  tags,
  defaultOpen = true,
}: {
  canManage: boolean;
  tags: Tag[];
  defaultOpen?: boolean;
}) {
  const [type, setType] = useState<"income" | "expense">("expense");
  const [state, formAction, pending] = useActionState(createMovement, null);
  const [open, setOpen] = useState(defaultOpen);

  if (!canManage) {
    return (
      <div className="card p-5">
        <p className="t-title mb-1">Lançamento bloqueado</p>
        <p className="t-meta">
          Seu usuário não tem permissão para registrar movimentos. Um administrador
          pode liberar isso em Ajustes.
        </p>
      </div>
    );
  }

  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="t-title">Novo lançamento</h2>
          <p className="t-meta mt-0.5">Entra no caixa assim que você salvar.</p>
        </div>
        <button
          type="button"
          className="btn btn-quiet shrink-0"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {open ? (
            <>
              <Minus size={15} strokeWidth={1.75} /> Recolher
            </>
          ) : (
            <>
              <Plus size={15} strokeWidth={1.75} /> Abrir
            </>
          )}
        </button>
      </div>

      {open && (
        <form action={formAction} className="space-y-4">
          {state?.error && !state?.ok && (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          )}

          <fieldset className="segmented w-full">
            <legend className="sr-only">Tipo de lançamento</legend>
            <input
              type="radio"
              id="type-expense"
              name="type"
              value="expense"
              className="sr-only"
              checked={type === "expense"}
              onChange={() => setType("expense")}
            />
            <label
              htmlFor="type-expense"
              className={`flex-1 text-center ${type === "expense" ? "active" : ""}`}
            >
              Despesa
            </label>
            <input
              type="radio"
              id="type-income"
              name="type"
              value="income"
              className="sr-only"
              checked={type === "income"}
              onChange={() => setType("income")}
            />
            <label
              htmlFor="type-income"
              className={`flex-1 text-center ${type === "income" ? "active" : ""}`}
            >
              Renda
            </label>
          </fieldset>

          <div>
            <label className="field-label" htmlFor="desc">
              Descrição
            </label>
            <input
              id="desc"
              name="description"
              className="input"
              maxLength={80}
              placeholder={
                type === "income" ? "Salário de setembro" : "Conta de luz — Copel"
              }
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="value">
                Valor
              </label>
              <input
                id="value"
                name="value"
                className="input num"
                inputMode="decimal"
                pattern="[0-9.,]+"
                placeholder="248,90"
                required
              />
            </div>
            <div>
              <label className="field-label" htmlFor="category">
                Categoria
              </label>
              <select id="category" name="category" className="select">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="date">
                Data
              </label>
              <input
                id="date"
                name="date"
                type="date"
                className="input num"
                defaultValue={todayISO()}
                required
              />
            </div>
            <div>
              <label className="field-label" htmlFor="due_date">
                Vencimento
                <span className="font-normal text-[var(--fg-ter)]"> · opcional</span>
              </label>
              <input id="due_date" name="due_date" type="date" className="input num" />
            </div>
          </div>

          {tags.length > 0 && (
            <fieldset>
              <legend className="field-label">
                Tags
                <span className="font-normal text-[var(--fg-ter)]">
                  {" "}
                  · opcional, até {MAX_TAGS_PER_MOVEMENT}
                </span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <label key={tag.id} className="cursor-pointer">
                    <input
                      type="checkbox"
                      name="tags"
                      value={tag.id}
                      className="peer sr-only"
                    />
                    <span className="tag-pick">{tag.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {type === "expense" && (
            <div className="rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-4 space-y-4">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span>
                  <span className="text-[0.875rem] font-semibold">Deixar como pendente</span>
                  <span className="block t-meta text-[0.75rem]">
                    Conta ainda a pagar, entra nos vencimentos.
                  </span>
                </span>
                <span className="relative inline-block">
                  <input
                    type="checkbox"
                    name="recurring"
                    className="peer sr-only"
                    defaultChecked
                  />
                  <span className="switch"></span>
                </span>
              </label>

              <div>
                <label className="field-label" htmlFor="reminder_days">
                  Avisar antes do vencimento
                </label>
                <select id="reminder_days" name="reminder_days" className="select">
                  {REMINDER_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button className="btn btn-primary w-full !py-3" disabled={pending}>
            {pending ? "Salvando…" : "Salvar lançamento"}
          </button>
        </form>
      )}
    </section>
  );
}
