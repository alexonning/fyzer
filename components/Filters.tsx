"use client";

import Link from "next/link";
import type { Tag } from "@/lib/tags";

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
  tags,
  tagId,
}: {
  type?: string;
  status?: string;
  tags: Tag[];
  tagId?: number;
}) {
  const build = (t?: string, s?: string, tag?: number) => {
    const p = new URLSearchParams();
    if (t) p.set("type", t);
    if (s) p.set("status", s);
    if (tag) p.set("tag", String(tag));
    const q = p.toString();
    return q ? `/lancamentos?${q}` : "/lancamentos";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex items-center gap-2.5">
          <span className="t-label">Tipo</span>
          <div className="segmented" role="group" aria-label="Filtrar por tipo">
            {TYPES.map((t) => (
              <Link
                key={t.label}
                href={build(t.value, status, tagId)}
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
                href={build(type, s.value, tagId)}
                aria-current={status === s.value ? "true" : undefined}
                className={status === s.value ? "active" : ""}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Tags ficam em linha própria: a lista cresce e não deve empurrar o resto. */}
      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <span className="t-label">Tag</span>
          <nav aria-label="Filtrar por tag" className="flex flex-wrap gap-1.5">
            <Link
              href={build(type, status, undefined)}
              aria-current={tagId ? undefined : "true"}
              className={`tag-link ${tagId ? "" : "active"}`}
            >
              Todas
            </Link>
            {tags.map((tag) => {
              const active = tagId === tag.id;
              return (
                <Link
                  key={tag.id}
                  href={build(type, status, active ? undefined : tag.id)}
                  aria-current={active ? "true" : undefined}
                  className={`tag-link ${active ? "active" : ""}`}
                >
                  {tag.name}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
