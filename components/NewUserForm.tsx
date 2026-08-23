"use client";

import { useActionState, useState } from "react";
import { Plus, Minus } from "lucide-react";
import { createUserAction } from "@/app/actions/users";
import { ALL_PERMISSIONS, PERMISSION_LABELS } from "@/lib/permissions";

export default function NewUserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, null);
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<"member" | "admin">("member");

  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="t-title">Novo usuário</h2>
          <p className="t-meta mt-0.5">
            Cada pessoa com acesso deve ter o próprio login e senha.
          </p>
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
              <Plus size={15} strokeWidth={1.75} /> Criar
            </>
          )}
        </button>
      </div>

      {open && (
        <form action={formAction} className="space-y-4 mt-5">
          {state?.error && (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          )}
          {state?.ok && state.message && (
            <p className="t-meta text-[var(--green)]">{state.message}</p>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="new-name">
                Nome
              </label>
              <input
                id="new-name"
                name="name"
                className="input"
                maxLength={80}
                placeholder="Marina Alcântara"
                required
              />
            </div>
            <div>
              <label className="field-label" htmlFor="new-username">
                Login
              </label>
              <input
                id="new-username"
                name="username"
                className="input num"
                pattern="[a-zA-Z0-9._-]{3,32}"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="marina"
                required
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="new-password">
              Senha inicial
              <span className="font-normal text-[var(--fg-ter)]"> · mínimo 10 caracteres</span>
            </label>
            <input
              id="new-password"
              name="password"
              type="password"
              className="input"
              minLength={10}
              autoComplete="new-password"
              required
            />
          </div>

          <fieldset>
            <legend className="field-label">Perfil</legend>
            <div className="segmented">
              <label className={role === "member" ? "active" : ""}>
                <input
                  type="radio"
                  name="role"
                  value="member"
                  className="sr-only"
                  checked={role === "member"}
                  onChange={() => setRole("member")}
                />
                Membro
              </label>
              <label className={role === "admin" ? "active" : ""}>
                <input
                  type="radio"
                  name="role"
                  value="admin"
                  className="sr-only"
                  checked={role === "admin"}
                  onChange={() => setRole("admin")}
                />
                Administrador
              </label>
            </div>
          </fieldset>

          {role === "member" ? (
            <div className="rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-4">
              <p className="t-label mb-2">O que este membro pode fazer</p>
              <div className="grid sm:grid-cols-2 gap-x-6">
                {ALL_PERMISSIONS.map((key) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-4 py-2 cursor-pointer"
                  >
                    <span className="text-[0.875rem]">{PERMISSION_LABELS[key]}</span>
                    <span className="relative inline-flex items-center">
                      <input
                        type="checkbox"
                        name={key}
                        className="peer sr-only"
                        defaultChecked={key !== "configure_box"}
                      />
                      <span className="switch"></span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <p className="t-meta">
              Administradores têm acesso total, inclusive à gestão de usuários.
            </p>
          )}

          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Criando…" : "Criar usuário"}
          </button>
        </form>
      )}
    </section>
  );
}
