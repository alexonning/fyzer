"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gauge,
  ArrowLeftRight,
  CalendarClock,
  SlidersHorizontal,
  LogOut,
} from "lucide-react";
import { logout } from "@/app/actions/auth";

const items = [
  { href: "/", label: "Início", icon: Gauge },
  { href: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight },
  { href: "/proximos", label: "Vencimentos", icon: CalendarClock },
  { href: "/configuracoes", label: "Ajustes", icon: SlidersHorizontal },
];

const isActive = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

export default function NavBar({
  userName,
  role,
  boxMode,
}: {
  userName: string;
  role: string;
  boxMode: string;
}) {
  const pathname = usePathname();
  const roleLabel = role === "admin" ? "Administrador" : "Membro";
  const boxLabel = boxMode === "shared" ? "caixa compartilhado" : "caixa individual";

  return (
    <>
      {/* Barra superior — desktop e mobile compartilham a marca */}
      <header className="material fixed inset-x-0 top-0 z-40">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <span className="mark w-8 h-8 text-[0.8rem]">R$</span>
              <span className="t-title">Gestor</span>
            </Link>

            <nav aria-label="Principal" className="hidden sm:flex items-center gap-0.5">
              {items.map((item) => {
                const active = isActive(item.href, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative px-3 py-2 text-[0.875rem] font-semibold rounded-[9px] transition-colors ${
                      active
                        ? "text-[var(--fg)]"
                        : "text-[var(--fg-sec)] hover:text-[var(--fg)] hover:bg-[var(--accent-soft)]"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute left-3 right-3 -bottom-[13px] h-[2px] bg-[var(--accent)] rounded-full" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="avatar w-8 h-8 shrink-0" aria-hidden="true">
                {userName.charAt(0).toUpperCase()}
              </span>
              <div className="leading-tight hidden md:block min-w-0">
                <p className="text-[0.8125rem] font-semibold truncate">{userName}</p>
                <p className="text-[0.6875rem] text-[var(--fg-ter)] truncate">
                  {roleLabel} · {boxLabel}
                </p>
              </div>
            </div>
            <form action={logout}>
              <button className="btn btn-icon" title="Sair da conta" aria-label="Sair da conta">
                <LogOut size={17} strokeWidth={1.75} />
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Abas inferiores — mobile */}
      <nav
        aria-label="Principal"
        className="material-sm fixed inset-x-0 bottom-0 z-40 sm:hidden border-x-0 border-b-0 rounded-t-2xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative h-16 flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? "text-[var(--fg)]" : "text-[var(--fg-ter)]"
                }`}
              >
                {active && (
                  <span className="absolute top-0 w-8 h-[2px] rounded-full bg-[var(--accent)]" />
                )}
                <Icon size={20} strokeWidth={active ? 2 : 1.75} />
                <span className="text-[0.625rem] font-semibold tracking-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
