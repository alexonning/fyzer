import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/db";
import { can } from "@/lib/permissions";
import { pendingWithDueDate } from "@/lib/movements";
import { dueStatus, formatBRL } from "@/lib/format";
import UpcomingRow from "@/components/UpcomingRow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vencimentos" };

type Pending = Record<string, unknown> & { _ds: string };

export default async function ProximosPage() {
  const user = await getCurrentUser();
  // O layout também redireciona, mas layout e página renderizam em
  // paralelo: sem esta guarda a página quebra antes do redirect valer.
  if (!user) redirect("/login");
  const showOwner = (await getSettings()).box_mode === "shared";
  const canEdit = can(user, "edit_delete");

  const pending: Pending[] = (await pendingWithDueDate(user)).map((m) => ({
    ...m,
    _ds: dueStatus(String(m.due_date), "pending"),
  }));

  const overdue = pending.filter((m) => m._ds === "overdue");
  const soon = pending.filter((m) => m._ds === "soon");
  const later = pending.filter((m) => m._ds === "ok");

  const sum = (items: Pending[]) =>
    items.reduce((acc, m) => acc + Number(m.value_cents), 0);

  const today = new Date().toLocaleDateString("pt-BR");

  return (
    <div className="space-y-8 sm:space-y-12">
      <header className="rise">
        <p className="t-label mb-3">
          Hoje é <span className="num">{today}</span>
        </p>
        <h1 className="t-display">Vencimentos</h1>
        <p className="t-meta mt-3 max-w-[50ch]">
          Despesas pendentes com data marcada. O aviso no navegador chega 7, 2 ou 1 dia
          antes, conforme você escolheu no lançamento.
        </p>
      </header>

      {pending.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="t-title mb-1">Nada a pagar por enquanto</p>
          <p className="t-meta max-w-[42ch] mx-auto">
            Ao lançar uma despesa com data de vencimento e deixá-la como pendente, ela
            passa a ser acompanhada aqui.
          </p>
          <Link href="/lancamentos" className="btn btn-ghost mt-5">
            Lançar uma despesa
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          <Section
            title="Vencidas"
            items={overdue}
            total={sum(overdue)}
            tone="var(--red)"
            canEdit={canEdit}
            showOwner={showOwner}
          />
          <Section
            title="Próximos 7 dias"
            items={soon}
            total={sum(soon)}
            tone="var(--amber)"
            canEdit={canEdit}
            showOwner={showOwner}
          />
          <Section
            title="Mais adiante"
            items={later}
            total={sum(later)}
            tone="var(--green)"
            canEdit={canEdit}
            showOwner={showOwner}
          />
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  items,
  total,
  tone,
  canEdit,
  showOwner,
}: {
  title: string;
  items: Pending[];
  total: number;
  tone: string;
  canEdit: boolean;
  showOwner: boolean;
}) {
  if (!items.length) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-4 px-1">
        <h2 className="t-title flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: tone }}
          />
          {title}
          <span className="num t-meta text-[0.8125rem]">{items.length}</span>
        </h2>
        <p className="num t-meta text-[0.8125rem]">{formatBRL(total)}</p>
      </div>

      <div className="space-y-2.5 stagger">
        {items.map((m) => (
          <UpcomingRow
            key={Number(m.id)}
            m={m}
            canEdit={canEdit}
            showOwner={showOwner}
          />
        ))}
      </div>
    </section>
  );
}
