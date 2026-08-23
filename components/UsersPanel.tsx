"use client";

import { useActionState, useState } from "react";
import { KeyRound, ShieldCheck, Trash2, X } from "lucide-react";
import {
  deleteUserAction,
  resetPasswordAction,
  setUserActiveAction,
  setUserRoleAction,
} from "@/app/actions/users";
import { updateMemberPerms } from "@/app/actions/settings";
import { ALL_PERMISSIONS, PERMISSION_LABELS } from "@/lib/permissions";

export type ManagedUser = {
  id: number;
  username: string;
  name: string;
  role: "admin" | "member";
  active: boolean;
  permissions: Record<string, boolean>;
  movements: number;
};

export default function UsersPanel({
  users,
  currentUserId,
  adminCount,
}: {
  users: ManagedUser[];
  currentUserId: number;
  adminCount: number;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="t-title">Usuários com acesso</h2>
      <p className="t-meta mt-1 mb-5 max-w-[52ch]">
        Administradores têm acesso total. Membros só fazem o que estiver marcado nas
        permissões.
      </p>

      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {users.map((u) => (
          <UserRow
            key={u.id}
            user={u}
            isSelf={u.id === currentUserId}
            lastAdmin={u.role === "admin" && adminCount <= 1}
          />
        ))}
      </ul>
    </section>
  );
}

function UserRow({
  user,
  isSelf,
  lastAdmin,
}: {
  user: ManagedUser;
  isSelf: boolean;
  lastAdmin: boolean;
}) {
  const [panel, setPanel] = useState<"none" | "perms" | "password">("none");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const protectedAccount = isSelf || lastAdmin;

  return (
    <li className="py-4">
      <div className="flex items-center gap-3">
        <span className="avatar w-9 h-9 shrink-0" aria-hidden="true">
          {user.name.charAt(0).toUpperCase()}
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-[0.9375rem] truncate tracking-[-0.01em]">
              {user.name}
            </p>
            <span className={`chip ${user.role === "admin" ? "chip-green" : "chip-quiet"}`}>
              {user.role === "admin" ? "Administrador" : "Membro"}
            </span>
            {!user.active && <span className="chip chip-red">Inativo</span>}
            {isSelf && <span className="chip chip-quiet">você</span>}
          </div>
          <p className="t-meta truncate">
            <span className="num text-[0.75rem]">{user.username}</span>
            {" · "}
            <span className="num text-[0.75rem]">{user.movements}</span>{" "}
            {user.movements === 1 ? "lançamento" : "lançamentos"}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {user.role === "member" && (
            <button
              type="button"
              className={`btn btn-icon ${panel === "perms" ? "!bg-[var(--accent-soft)] !text-[var(--fg)]" : ""}`}
              onClick={() => setPanel((p) => (p === "perms" ? "none" : "perms"))}
              title="Permissões"
              aria-label={`Permissões de ${user.name}`}
            >
              <ShieldCheck size={16} strokeWidth={1.75} />
            </button>
          )}

          <button
            type="button"
            className={`btn btn-icon ${panel === "password" ? "!bg-[var(--accent-soft)] !text-[var(--fg)]" : ""}`}
            onClick={() => setPanel((p) => (p === "password" ? "none" : "password"))}
            title="Redefinir senha"
            aria-label={`Redefinir senha de ${user.name}`}
          >
            <KeyRound size={16} strokeWidth={1.75} />
          </button>

          {!protectedAccount &&
            (confirmingDelete ? (
              <>
                <form action={deleteUserAction}>
                  <input type="hidden" name="target_id" value={user.id} />
                  <button className="btn btn-danger !py-1.5 !px-2.5 !text-[0.75rem]">
                    Excluir
                  </button>
                </form>
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => setConfirmingDelete(false)}
                  aria-label="Cancelar exclusão"
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-icon hover:!text-[var(--red)]"
                onClick={() => setConfirmingDelete(true)}
                title="Excluir usuário"
                aria-label={`Excluir ${user.name}`}
              >
                <Trash2 size={15} strokeWidth={1.75} />
              </button>
            ))}

          {!protectedAccount && (
            <form action={setUserActiveAction} className="ml-1">
              <input type="hidden" name="target_id" value={user.id} />
              <label className="relative inline-flex items-center cursor-pointer">
                <span className="sr-only">
                  {user.active ? `Desativar ${user.name}` : `Ativar ${user.name}`}
                </span>
                <input
                  type="checkbox"
                  name="active"
                  className="peer sr-only"
                  defaultChecked={user.active}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                />
                <span className="switch"></span>
              </label>
            </form>
          )}
        </div>
      </div>

      {confirmingDelete && (
        <p className="t-meta mt-2 text-[var(--red)]">
          Excluir remove também os {user.movements} lançamentos desse usuário.
        </p>
      )}

      {panel === "perms" && <PermissionsInline user={user} />}
      {panel === "password" && (
        <PasswordInline user={user} onDone={() => setPanel("none")} />
      )}

      {!isSelf && (
        <form action={setUserRoleAction} className="mt-3 flex items-center gap-2">
          <input type="hidden" name="target_id" value={user.id} />
          <span className="t-label">Perfil</span>
          <div className="segmented">
            <label className={user.role === "member" ? "active" : ""}>
              <input
                type="radio"
                name="role"
                value="member"
                className="sr-only"
                defaultChecked={user.role === "member"}
                disabled={lastAdmin}
                onChange={(e) => e.currentTarget.form?.requestSubmit()}
              />
              Membro
            </label>
            <label className={user.role === "admin" ? "active" : ""}>
              <input
                type="radio"
                name="role"
                value="admin"
                className="sr-only"
                defaultChecked={user.role === "admin"}
                onChange={(e) => e.currentTarget.form?.requestSubmit()}
              />
              Administrador
            </label>
          </div>
          {lastAdmin && (
            <span className="t-meta">último administrador ativo</span>
          )}
        </form>
      )}
    </li>
  );
}

function PermissionsInline({ user }: { user: ManagedUser }) {
  const [state, formAction, pending] = useActionState(updateMemberPerms, null);

  return (
    <form
      action={formAction}
      className="mt-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-4"
    >
      <input type="hidden" name="target_id" value={user.id} />
      <p className="t-label mb-3">Permissões de {user.name}</p>

      <div className="grid sm:grid-cols-2 gap-x-6">
        {ALL_PERMISSIONS.map((key) => (
          <label
            key={key}
            className="flex items-center justify-between gap-4 py-2 cursor-pointer"
          >
            <span className="text-[0.875rem]">{PERMISSION_LABELS[key]}</span>
            <span className="relative inline-flex items-center">
              <input
                type="checkbox"
                name={key}
                className="peer sr-only"
                defaultChecked={user.permissions[key] === true}
              />
              <span className="switch"></span>
            </span>
          </label>
        ))}
      </div>

      {state?.error && (
        <p className="form-error mt-3" role="alert">
          {state.error}
        </p>
      )}

      <button className="btn btn-primary mt-4 !py-2 !text-[0.8125rem]" disabled={pending}>
        {pending ? "Salvando…" : "Salvar permissões"}
      </button>
    </form>
  );
}

function PasswordInline({
  user,
  onDone,
}: {
  user: ManagedUser;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, null);

  return (
    <form
      action={formAction}
      className="mt-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-4"
    >
      <input type="hidden" name="target_id" value={user.id} />
      <label className="field-label" htmlFor={`pwd-${user.id}`}>
        Nova senha para {user.name}
      </label>
      <div className="flex flex-wrap items-start gap-2">
        <input
          id={`pwd-${user.id}`}
          name="password"
          type="password"
          className="input flex-1 min-w-[14rem]"
          placeholder="ao menos 10 caracteres"
          minLength={10}
          autoComplete="new-password"
          required
        />
        <button className="btn btn-primary !py-2.5" disabled={pending}>
          {pending ? "Salvando…" : "Redefinir"}
        </button>
        <button type="button" className="btn btn-ghost !py-2.5" onClick={onDone}>
          Cancelar
        </button>
      </div>

      {state?.error && (
        <p className="form-error mt-3" role="alert">
          {state.error}
        </p>
      )}
      {state?.ok && state.message && (
        <p className="t-meta mt-3 text-[var(--green)]">{state.message}</p>
      )}
    </form>
  );
}
