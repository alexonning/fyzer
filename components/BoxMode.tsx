"use client";

import { useActionState, useState } from "react";
import { setBoxMode } from "@/app/actions/settings";

const MODES = [
  {
    value: "shared",
    label: "Compartilhado",
    hint: "Um saldo só, somando os lançamentos dos dois usuários.",
  },
  {
    value: "individual",
    label: "Individual",
    hint: "Cada usuário enxerga apenas o próprio saldo.",
  },
] as const;

export default function BoxMode({
  current,
  disabled,
}: {
  current: string;
  disabled: boolean;
}) {
  const [state, formAction, pending] = useActionState(setBoxMode, null);
  const [mode, setMode] = useState(current);

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="t-title">Modo do caixa</h2>
      <p className="t-meta mt-1 mb-5 max-w-[52ch]">
        {disabled
          ? "Só o administrador altera este modo."
          : "Define se o saldo é somado entre os usuários ou separado por pessoa."}
      </p>

      <form action={formAction} className="space-y-4">
        <fieldset className="grid sm:grid-cols-2 gap-3" disabled={disabled}>
          <legend className="sr-only">Modo do caixa</legend>
          {MODES.map((m) => {
            const selected = mode === m.value;
            return (
              <label
                key={m.value}
                className={`rounded-[12px] border p-4 cursor-pointer transition-colors ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--line-strong)] hover:border-[var(--fg-ter)]"
                } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
              >
                <input
                  type="radio"
                  name="mode"
                  value={m.value}
                  className="sr-only"
                  checked={selected}
                  onChange={() => setMode(m.value)}
                  disabled={disabled}
                />
                <span className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-[0.9375rem]">{m.label}</span>
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent)]"
                        : "border-[var(--line-strong)]"
                    }`}
                  />
                </span>
                <span className="block t-meta mt-1.5">{m.hint}</span>
              </label>
            );
          })}
        </fieldset>

        {state?.error && (
          <p className="form-error" role="alert">
            {state.error}
          </p>
        )}

        {!disabled && (
          <button className="btn btn-primary" disabled={pending || mode === current}>
            {pending ? "Salvando…" : "Salvar modo"}
          </button>
        )}
      </form>
    </section>
  );
}
