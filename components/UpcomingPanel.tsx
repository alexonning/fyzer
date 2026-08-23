"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useNotifications } from "@/components/NotificationsProvider";

const fmt = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function UpcomingPanel({ canManage }: { canManage: boolean }) {
  const { upcoming } = useNotifications();

  if (!upcoming.length) {
    return (
      <section className="card p-6 sm:p-7 flex items-start gap-4">
        <span
          aria-hidden="true"
          className="w-1 self-stretch rounded-full bg-[var(--green-soft)] shrink-0"
        />
        <div>
          <h2 className="t-title">Nenhuma conta vencendo</h2>
          <p className="t-meta mt-1 max-w-[46ch]">
            Quando uma despesa pendente se aproximar do vencimento, ela aparece aqui e
            você recebe o aviso no navegador.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="vencimentos-titulo">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 id="vencimentos-titulo" className="t-title">
          Vencendo agora
          <span className="num t-meta ml-2 text-[0.8125rem]">{upcoming.length}</span>
        </h2>
        {canManage && (
          <Link href="/proximos" className="t-meta link inline-flex items-center gap-1">
            Abrir vencimentos
            <ArrowUpRight size={13} strokeWidth={1.75} />
          </Link>
        )}
      </div>

      <ul className="divide-y divide-[var(--line)]">
        {upcoming.map((n) => (
          <li key={n.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{
                background: n.type === "overdue" ? "var(--red)" : "var(--amber)",
              }}
            />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[0.9375rem] truncate tracking-[-0.01em]">
                {n.description}
              </p>
              <p className="t-meta num text-[0.75rem]">vence {n.due_date}</p>
            </div>
            <span className={`chip ${n.type === "overdue" ? "chip-red" : "chip-amber"}`}>
              {n.label}
            </span>
            <span className="num text-[0.9375rem] font-medium shrink-0 tabular-nums">
              {fmt(n.value_cents)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
