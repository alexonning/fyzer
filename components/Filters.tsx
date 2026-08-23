"use client";

import Link from "next/link";

const TYPES = [
  { value: undefined, label: "Tudo" },
  { value: "income", label: "Rendas" },
  { value: "expense", label: "Despesas" },
] as const;

const STATUSES = [
  { value: undefined, label: "Tudo" },
  { value: "paid", label: "Pagos" },
  { value: "pending", label: "Pendentes" },
] as const;

export default function Filters({
  type,
  status,
}: {
  type?: string;
  status?: string;
}) {
  const build = (t?: string, s?: string) => {
    const p = new URLSearchParams();
    if (t) p.set("type", t);
    if (s) p.set("status", s);
    const q = p.toString();
    return q ? `/lancamentos?${q}` : "/lancamentos";
  };

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <div className="flex items-center gap-2.5">
        <span className="t-label">Tipo</span>
        <div className="segmented" role="group" aria-label="Filtrar por tipo">
          {TYPES.map((t) => (
            <Link
              key={t.label}
              href={build(t.value, status)}
              aria-current={type === t.value ? "true" : undefined}
              className={type === t.value ? "active" : ""}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="t-label">Situação</span>
        <div className="segmented" role="group" aria-label="Filtrar por situação">
          {STATUSES.map((s) => (
            <Link
              key={s.label}
              href={build(type, s.value)}
              aria-current={status === s.value ? "true" : undefined}
              className={status === s.value ? "active" : ""}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
