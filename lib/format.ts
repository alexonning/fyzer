export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function parseBRLToCents(input: string): number {
  const cleaned = String(input).replace(/[^\d,.-]/g, "");
  const normalized = cleaned.replace(/\.(?=\d{3}(?!\d))/g, "").replace(",", ".");
  const num = parseFloat(normalized);
  if (Number.isNaN(num) || num < 0) throw new Error("Valor inválido");
  return Math.round(num * 100);
}

export function formatDate(input: string): string {
  if (!input) return "—";
  const d = new Date(input + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function dueStatus(dueDate: string | null, status: string): string {
  if (status === "paid" || !dueDate) return "ok";
  const today = new Date(todayISO() + "T00:00:00").getTime();
  const due = new Date(dueDate + "T00:00:00").getTime();
  const days = Math.floor((due - today) / 86400000);
  if (days < 0) return "overdue";
  if (days <= 7) return "soon";
  return "ok";
}

export function daysUntil(dueDate: string | null): number | null {
  if (!dueDate) return null;
  const today = new Date(todayISO() + "T00:00:00").getTime();
  const due = new Date(dueDate + "T00:00:00").getTime();
  return Math.round((due - today) / 86400000);
}