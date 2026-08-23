import type { Row } from "./db";

export type PermissionKey =
  | "manage_movements"
  | "edit_delete"
  | "view_reports"
  | "configure_box";

export const ALL_PERMISSIONS: PermissionKey[] = [
  "manage_movements",
  "edit_delete",
  "view_reports",
  "configure_box",
];

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  manage_movements: "Lançar movimentos",
  edit_delete: "Editar e excluir",
  view_reports: "Ver relatórios",
  configure_box: "Configurar caixa",
};

/** Aceita JSONB (objeto) ou texto legado, sem confiar no formato. */
function parsePerms(raw: unknown): Record<string, boolean> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, boolean>;
  }
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

/**
 * Fonte única de autorização. Usada tanto para esconder controles na interface
 * quanto para barrar a ação no servidor — a interface é conveniência, a
 * checagem do servidor é o que vale.
 */
export function can(user: Row | null, perm: PermissionKey): boolean {
  if (!user) return false;
  if (user.active === false) return false;
  if (user.role === "admin") return true;
  return parsePerms(user.permissions)[perm] === true;
}

export function isAdmin(user: Row | null): boolean {
  return !!user && user.active !== false && user.role === "admin";
}

export function userPermissions(user: Row): Record<PermissionKey, boolean> {
  const base: Record<PermissionKey, boolean> = {
    manage_movements: false,
    edit_delete: false,
    view_reports: false,
    configure_box: false,
  };
  if (user.role === "admin") {
    ALL_PERMISSIONS.forEach((p) => (base[p] = true));
    return base;
  }
  const perms = parsePerms(user.permissions);
  ALL_PERMISSIONS.forEach((p) => (base[p] = perms[p] === true));
  return base;
}
