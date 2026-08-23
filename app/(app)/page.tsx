import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, listTags } from "@/lib/db";
import { can } from "@/lib/permissions";
import { listMovements, summary } from "@/lib/movements";
import { formatBRL } from "@/lib/format";
import UpcomingPanel from "@/components/UpcomingPanel";
import MovementForm from "@/components/MovementForm";
import MovementRow from "@/components/MovementRow";

export const dynamic = "force-dynamic";

function firstName(name: string) {
  return name.trim().split(/\s+/)[0];
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  // O layout também redireciona, mas layout e página renderizam em
  // paralelo: sem esta guarda a página quebra antes do redirect valer.
  if (!user) redirect("/login");
  const [settings, s, allRecent, tags] = await Promise.all([
    getSettings(),
    summary(user),
    listMovements(user),
    listTags(),
  ]);
  const recent = allRecent.slice(0, 6);
  const showOwner = settings.box_mode === "shared";
  const canManage = can(user, "manage_movements");
  const canEdit = can(user, "edit_delete");

  const total = s.income + s.outcome;
  const incomeShare = total > 0 ? Math.round((s.income / total) * 100) : 0;

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* Cabeçalho */}
      <header className="rise">
        <p className="t-label mb-3">
          {settings.box_mode === "shared" ? "Caixa compartilhado" : "Caixa individual"}
        </p>
        <h1 className="t-display">Olá, {firstName(String(user.name))}</h1>
        <p className="t-meta mt-3 max-w-[52ch]">
          {settings.box_mode === "shared"
            ? "Os lançamentos dos dois usuários somam no mesmo saldo."
            : "Só os seus lançamentos entram nesta conta."}
        </p>
      </header>

      {/* Saldo em destaque + indicadores secundários (grade assimétrica) */}
      <section aria-labelledby="resumo" className="grid lg:grid-cols-5 gap-4">
        <h2 id="resumo" className="sr-only">
          Resumo do caixa
        </h2>

        <article className="card-feature lg:col-span-3 p-7 sm:p-8 flex flex-col justify-center gap-7 rise">
          <div className="relative flex items-start justify-between gap-4">
            <p className="t-label" style={{ color: "inherit", opacity: 0.6 }}>
              Saldo atual
            </p>
            {s.balance < 0 && (
              <span className="chip" style={{ background: "rgba(255,255,255,0.14)", color: "inherit" }}>
                No vermelho
              </span>
            )}
          </div>
          <div className="relative">
            <p className="num num-xl">{formatBRL(s.balance)}</p>
            {total > 0 && (
              <>
                <div
                  className="mt-6 h-1 w-full rounded-full overflow-hidden flex gap-[3px]"
                  role="presentation"
                >
                  <span
                    className="h-full rounded-full"
                    style={{ width: `${incomeShare}%`, background: "currentColor", opacity: 0.9 }}
                  />
                  <span
                    className="h-full rounded-full flex-1"
                    style={{ background: "currentColor", opacity: 0.24 }}
                  />
                </div>
                <p className="mt-3 text-[0.75rem]" style={{ opacity: 0.6 }}>
                  <span className="num">{incomeShare}%</span> do movimento do período é
                  renda
                </p>
              </>
            )}
          </div>
        </article>

        <div className="lg:col-span-2 grid sm:grid-cols-3 lg:grid-cols-1 gap-3 stagger">
          <Stat label="Rendas" value={formatBRL(s.income)} tone="green" />
          <Stat label="Despesas" value={formatBRL(s.outcome)} />
          <Stat label="Pendentes" value={formatBRL(s.pendingExpense)} tone="amber" />
        </div>
      </section>

      <UpcomingPanel canManage={canManage} />

      <section className="grid lg:grid-cols-2 gap-4 lg:gap-6 items-start">
        <MovementForm canManage={canManage} tags={tags} />

        <div className="space-y-3">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="t-title">Recentes</h2>
            <Link href="/lancamentos" className="t-meta link inline-flex items-center gap-1">
              Ver todos
              <ArrowUpRight size={13} strokeWidth={1.75} />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="t-title mb-1">Nada lançado ainda</p>
              <p className="t-meta max-w-[34ch] mx-auto">
                Registre a primeira renda ou despesa no formulário ao lado para o saldo
                começar a fazer sentido.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 stagger">
              {recent.map((m) => (
                <MovementRow
                  key={Number(m.id)}
                  m={m}
                  canEdit={canEdit}
                  showOwner={showOwner}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "green" | "amber";
}) {
  const color =
    tone === "green" ? "var(--green)" : tone === "amber" ? "var(--amber)" : "var(--fg)";

  return (
    <article className="card card-hover px-4 py-3.5 flex flex-col sm:flex-row lg:flex-row items-start sm:items-center justify-between gap-1 sm:gap-3">
      <p className="t-label">{label}</p>
      <p className="num text-[1.0625rem] font-medium" style={{ color }}>
        {value}
      </p>
    </article>
  );
}
