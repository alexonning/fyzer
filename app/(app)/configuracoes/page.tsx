import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, listTagsWithUsage, listUsers, query } from "@/lib/db";
import { can, isAdmin, userPermissions } from "@/lib/permissions";
import type { TagWithUsage } from "@/lib/tags";
import BoxMode from "@/components/BoxMode";
import NotificationToggle from "@/components/NotificationToggle";
import UsersPanel, { type ManagedUser } from "@/components/UsersPanel";
import TagsPanel from "@/components/TagsPanel";
import NewUserForm from "@/components/NewUserForm";
import OwnPasswordForm from "@/components/OwnPasswordForm";
import { logout } from "@/app/actions/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ajustes" };

export default async function ConfiguracoesPage() {
  const user = await getCurrentUser();
  // O layout também redireciona, mas layout e página renderizam em
  // paralelo: sem esta guarda a página quebra antes do redirect valer.
  if (!user) redirect("/login");
  const settings = await getSettings();
  const admin = isAdmin(user);

  const managed: ManagedUser[] = admin ? await loadManagedUsers() : [];
  const tags: TagWithUsage[] = admin ? await listTagsWithUsage() : [];
  const adminCount = managed.filter((u) => u.role === "admin" && u.active).length;
  const perms = userPermissions(user);

  return (
    <div className="space-y-8 sm:space-y-10 max-w-2xl">
      <header className="rise">
        <p className="t-label mb-3">Conta e caixa</p>
        <h1 className="t-display">Ajustes</h1>
      </header>

      <BoxMode
        current={String(settings.box_mode)}
        disabled={!can(user, "configure_box")}
      />

      {admin && (
        <>
          <UsersPanel
            users={managed}
            currentUserId={Number(user.id)}
            adminCount={adminCount}
          />
          <NewUserForm />
          <TagsPanel tags={tags} />
        </>
      )}

      <section className="card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="t-title">Avisos no navegador</h2>
            <p className="t-meta mt-1 max-w-[46ch]">
              Lembretes de vencimento 7, 2 ou 1 dia antes, e das contas já vencidas.
              Depende da permissão de notificação do navegador.
            </p>
          </div>
          <NotificationToggle enabled={user.notify_enabled !== false} />
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="t-title">Sua conta</h2>

        <dl className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          <div className="flex items-center justify-between py-3">
            <dt className="t-meta">Nome</dt>
            <dd className="text-[0.9375rem] font-medium">{String(user.name)}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="t-meta">Login</dt>
            <dd className="text-[0.9375rem] font-medium num">{String(user.username)}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="t-meta">Perfil</dt>
            <dd>
              <span className="chip chip-quiet">
                {admin ? "Administrador" : "Membro"}
              </span>
            </dd>
          </div>
          {!admin && (
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="t-meta">Pode</dt>
              <dd className="flex flex-wrap justify-end gap-1.5">
                {Object.entries(perms)
                  .filter(([, allowed]) => allowed)
                  .map(([key]) => (
                    <span key={key} className="chip chip-quiet">
                      {LABELS[key] ?? key}
                    </span>
                  ))}
                {Object.values(perms).every((v) => !v) && (
                  <span className="t-meta">somente consultar</span>
                )}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-5 flex flex-wrap items-start gap-3">
          <OwnPasswordForm />
        </div>

        <form action={logout} className="mt-5 pt-5 border-t border-[var(--line)]">
          <button className="btn btn-danger">
            <LogOut size={16} strokeWidth={1.75} />
            Sair da conta
          </button>
        </form>
      </section>
    </div>
  );
}

const LABELS: Record<string, string> = {
  manage_movements: "Lançar",
  edit_delete: "Editar e excluir",
  view_reports: "Relatórios",
  configure_box: "Configurar caixa",
};

/** Lista de usuários já sem campos sensíveis, pronta para o componente cliente. */
async function loadManagedUsers(): Promise<ManagedUser[]> {
  const [users, counts] = await Promise.all([
    listUsers(),
    query<{ user_id: number; total: string }>(
      "SELECT user_id, COUNT(*)::text AS total FROM movements GROUP BY user_id"
    ),
  ]);

  const byUser = new Map(counts.map((c) => [Number(c.user_id), Number(c.total)]));

  return users.map((u) => ({
    id: Number(u.id),
    username: String(u.username),
    name: String(u.name),
    role: u.role === "admin" ? "admin" : "member",
    active: u.active !== false,
    permissions: userPermissions(u),
    movements: byUser.get(Number(u.id)) ?? 0,
  }));
}
