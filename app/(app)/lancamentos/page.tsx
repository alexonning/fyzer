import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/db";
import { can } from "@/lib/permissions";
import { listMovements } from "@/lib/movements";
import { formatBRL } from "@/lib/format";
import MovementForm from "@/components/MovementForm";
import MovementRow from "@/components/MovementRow";
import Filters from "@/components/Filters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Lançamentos" };

type SearchParams = Promise<{ type?: string; status?: string }>;

export default async function LancamentosPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const user = (await getCurrentUser())!;
  const showOwner = (await getSettings()).box_mode === "shared";
  const canEdit = can(user, "edit_delete");
  const canManage = can(user, "manage_movements");

  const type =
    params.type === "income" ? "income" : params.type === "expense" ? "expense" : undefined;
  const status =
    params.status === "paid" ? "paid" : params.status === "pending" ? "pending" : undefined;

  const rows = await listMovements(user, { type, status });
  const filtered = Boolean(type || status);
  const total = rows.reduce(
    (acc, m) =>
      acc + (String(m.type) === "income" ? Number(m.value_cents) : -Number(m.value_cents)),
    0
  );

  return (
    <div className="space-y-8 sm:space-y-10">
      <header className="rise">
        <p className="t-label mb-3">Histórico</p>
        <h1 className="t-display">Lançamentos</h1>
        <p className="t-meta mt-3">
          <span className="num">{rows.length}</span>{" "}
          {rows.length === 1 ? "registro" : "registros"}
          {filtered ? " no filtro atual" : " no total"} · resultado{" "}
          <span className="num">{formatBRL(total)}</span>
        </p>
      </header>

      <MovementForm canManage={canManage} defaultOpen={false} />

      <section className="space-y-4">
        <Filters type={type} status={status} />

        {rows.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="t-title mb-1">
              {filtered ? "Nenhum registro com esses filtros" : "Nenhum lançamento ainda"}
            </p>
            <p className="t-meta max-w-[40ch] mx-auto">
              {filtered
                ? "Ajuste tipo ou situação para ver outros registros."
                : "Assim que você salvar o primeiro movimento, ele aparece aqui."}
            </p>
            {filtered && (
              <Link href="/lancamentos" className="btn btn-ghost mt-5">
                Limpar filtros
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-2.5 stagger">
            {rows.map((m) => (
              <MovementRow
                key={Number(m.id)}
                m={m}
                canEdit={canEdit}
                showOwner={showOwner}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
