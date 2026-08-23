export type Tag = { id: number; name: string };

/** Etiqueta com quantos lançamentos a usam — para o painel do administrador. */
export type TagWithUsage = Tag & { movements: number };

/**
 * Lê as tags de um lançamento vindas do json_agg da consulta. Fica aqui, longe
 * do pool de conexões, porque quem exibe a linha é componente de cliente.
 */
export function tagsOf(row: Record<string, unknown>): Tag[] {
  const raw = row.tags;
  const list = typeof raw === "string" ? safeParse(raw) : raw;
  if (!Array.isArray(list)) return [];
  return list
    .filter((t): t is { id: number; name: string } => !!t && typeof t === "object")
    .map((t) => ({ id: Number(t.id), name: String(t.name) }));
}

function safeParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}
