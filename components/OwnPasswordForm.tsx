"use client";

import { useActionState, useState } from "react";
import { changeOwnPasswordAction } from "@/app/actions/users";

export default function OwnPasswordForm() {
  const [state, formAction, pending] = useActionState(changeOwnPasswordAction, null);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
        Trocar minha senha
      </button>
    );
  }

  return (
    <form action={formAction} className="space-y-3 max-w-sm">
      {state?.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}

      <div>
        <label className="field-label" htmlFor="current_password">
          Senha atual
        </label>
        <input
          id="current_password"
          name="current_password"
          type="password"
          className="input"
          autoComplete="current-password"
          required
        />
      </div>

      <div>
        <label className="field-label" htmlFor="new_password">
          Nova senha
          <span className="font-normal text-[var(--fg-ter)]"> · mínimo 10 caracteres</span>
        </label>
        <input
          id="new_password"
          name="password"
          type="password"
          className="input"
          minLength={10}
          autoComplete="new-password"
          required
        />
      </div>

      <p className="t-meta">
        Ao trocar a senha, todas as sessões abertas são encerradas e você entra de novo.
      </p>

      <div className="flex items-center gap-2">
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Salvando…" : "Salvar senha"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
