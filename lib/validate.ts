import { CATEGORIES, REMINDER_OPTIONS } from "./constants";

/** Erro de validação: mensagem já pronta para mostrar ao usuário. */
export class ValidationError extends Error {}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const USERNAME = /^[a-z0-9._-]{3,32}$/;

export function text(
  value: FormDataEntryValue | null,
  field: string,
  { min = 1, max = 80 }: { min?: number; max?: number } = {}
): string {
  const v = String(value ?? "").trim();
  if (v.length < min) throw new ValidationError(`Informe ${field}.`);
  if (v.length > max)
    throw new ValidationError(`${capitalize(field)} deve ter até ${max} caracteres.`);
  return v;
}

export function isoDate(
  value: FormDataEntryValue | null,
  field: string,
  { optional = false }: { optional?: boolean } = {}
): string | null {
  const v = String(value ?? "").trim();
  if (!v) {
    if (optional) return null;
    throw new ValidationError(`Informe ${field}.`);
  }
  if (!ISO_DATE.test(v)) throw new ValidationError(`${capitalize(field)} inválida.`);
  const parsed = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== v) {
    throw new ValidationError(`${capitalize(field)} inválida.`);
  }
  const year = Number(v.slice(0, 4));
  if (year < 2000 || year > 2100) {
    throw new ValidationError(`${capitalize(field)} fora do intervalo aceito.`);
  }
  return v;
}

export function oneOf<T extends string>(
  value: FormDataEntryValue | null,
  allowed: readonly T[],
  field: string
): T {
  const v = String(value ?? "").trim();
  if (!(allowed as readonly string[]).includes(v)) {
    throw new ValidationError(`${capitalize(field)} inválida.`);
  }
  return v as T;
}

export function category(value: FormDataEntryValue | null): string {
  return oneOf(value, CATEGORIES, "categoria");
}

export function reminderDays(value: FormDataEntryValue | null): number | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  const allowed = REMINDER_OPTIONS.map((r) => r.value);
  if (!allowed.includes(v as (typeof allowed)[number])) {
    throw new ValidationError("Lembrete inválido.");
  }
  return Number(v);
}

/** Nome de etiqueta: curto, sem quebra de linha e sem virar parágrafo. */
export function tagName(value: FormDataEntryValue | null): string {
  const v = text(value, "um nome para a tag", { max: 24 });
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,&/+'-]*$/u.test(v)) {
    throw new ValidationError(
      "A tag aceita letras, números, espaço e os sinais . , & / + ' -"
    );
  }
  return v;
}

/** Ids de tags marcadas no formulário: ignora vazios, remove repetidos e limita. */
export function tagIds(values: FormDataEntryValue[]): number[] {
  const ids = new Set<number>();
  for (const value of values) {
    const raw = String(value ?? "").trim();
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isInteger(n) || n <= 0) throw new ValidationError("Tag inválida.");
    ids.add(n);
  }
  if (ids.size > MAX_TAGS_PER_MOVEMENT) {
    throw new ValidationError(
      `Escolha no máximo ${MAX_TAGS_PER_MOVEMENT} tags por lançamento.`
    );
  }
  return [...ids];
}

export const MAX_TAGS_PER_MOVEMENT = 6;

export function positiveId(value: FormDataEntryValue | null, field = "registro"): number {
  const n = Number(String(value ?? ""));
  if (!Number.isInteger(n) || n <= 0) throw new ValidationError(`${capitalize(field)} inválido.`);
  return n;
}

export function checkbox(value: FormDataEntryValue | null): boolean {
  return value === "on" || value === "true";
}

export function username(value: FormDataEntryValue | null): string {
  const v = String(value ?? "").trim().toLowerCase();
  if (!USERNAME.test(v)) {
    throw new ValidationError(
      "Usuário deve ter de 3 a 32 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado."
    );
  }
  return v;
}

/** Mínimo defensável sem virar teatro de segurança: tamanho acima de tudo. */
export function password(value: FormDataEntryValue | null): string {
  const v = String(value ?? "");
  if (v.length < 10) throw new ValidationError("A senha precisa ter ao menos 10 caracteres.");
  if (v.length > 200) throw new ValidationError("Senha longa demais.");
  if (/^\s|\s$/.test(v)) throw new ValidationError("A senha não pode começar ou terminar com espaço.");
  return v;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
