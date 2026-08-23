"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "@/app/actions/auth";

export default function LoginForm({ showDemoHint }: { showDemoHint: boolean }) {
  const [state, formAction, pending] = useActionState(login, null);
  const passwordChanged = useSearchParams().get("senha") === "alterada";

  return (
    <main
      id="conteudo"
      className="relative z-[2] min-h-[100dvh] grid lg:grid-cols-[1.05fr_1fr]"
    >
      {/* Coluna editorial — some no mobile para o formulário ficar acima da dobra */}
      <section className="hidden lg:flex flex-col justify-between p-14 bg-[var(--bg-sunken)] border-r border-[var(--line)]">
        <div className="flex items-center gap-2.5">
          <span className="mark w-8 h-8 text-[0.8rem]">R$</span>
          <span className="t-title">Gestor Financeiro</span>
        </div>

        <div className="max-w-[30rem]">
          <h1 className="t-display">Todo dinheiro que entra, sai e ainda vai vencer.</h1>
          <p className="t-meta mt-5 max-w-[38ch]">
            Um caixa só para os dois ou um para cada, com lembrete antes de cada
            vencimento.
          </p>
        </div>

        <dl className="grid grid-cols-3 gap-6 pt-8 border-t border-[var(--line)]">
          <div>
            <dt className="t-label mb-2">Caixa</dt>
            <dd className="text-[0.8125rem] font-semibold">Compartilhado ou individual</dd>
          </div>
          <div>
            <dt className="t-label mb-2">Lembretes</dt>
            <dd className="text-[0.8125rem] font-semibold">
              <span className="num">7</span>, <span className="num">2</span> ou{" "}
              <span className="num">1</span> dia antes
            </dd>
          </div>
          <div>
            <dt className="t-label mb-2">Dados</dt>
            <dd className="text-[0.8125rem] font-semibold">No seu dispositivo</dd>
          </div>
        </dl>
      </section>

      {/* Coluna do formulário */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[22rem] rise">
          <div className="lg:hidden flex items-center gap-2.5 mb-10">
            <span className="mark w-9 h-9 text-[0.85rem]">R$</span>
            <span className="t-title">Gestor Financeiro</span>
          </div>

          <h2 className="text-[1.5rem] font-semibold tracking-[-0.03em]">Entrar</h2>
          <p className="t-meta mt-1.5 mb-8">Use o login e a senha cadastrados.</p>

          {passwordChanged && (
            <p className="t-meta mb-5 text-[var(--green)]" role="status">
              Senha alterada. Entre novamente.
            </p>
          )}

          <form action={formAction} className="space-y-4">
            {state?.error && (
              <p className="form-error" role="alert">
                {state.error}
              </p>
            )}

            <div>
              <label className="field-label" htmlFor="username">
                Usuário
              </label>
              <input
                id="username"
                name="username"
                className="input"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="admin"
                aria-invalid={state?.error ? true : undefined}
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="password">
                Senha
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className="input"
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={state?.error ? true : undefined}
                minLength={4}
                required
              />
            </div>

            <button className="btn btn-primary w-full !py-3" disabled={pending}>
              {pending ? "Entrando…" : "Entrar"}
            </button>
          </form>

          {showDemoHint && (
            <details className="mt-8 pt-6 border-t border-[var(--line)]">
              <summary className="t-meta cursor-pointer font-semibold list-none select-none hover:text-[var(--fg)] transition-colors">
                Contas de desenvolvimento
              </summary>
              <div className="mt-3 space-y-1.5">
                <p className="t-meta num text-[0.75rem]">admin · admin123</p>
                <p className="t-meta num text-[0.75rem]">membro · membro123</p>
              </div>
            </details>
          )}
        </div>
      </section>
    </main>
  );
}
