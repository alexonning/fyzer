"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { X } from "lucide-react";

type NotifItem = {
  id: string;
  description: string;
  label: string;
  type: string;
  value_cents: number;
  due_date: string;
  fire: boolean;
};

type Ctx = {
  upcoming: NotifItem[];
  refresh: () => Promise<void>;
};

const NotificationsContext = createContext<Ctx>({ upcoming: [], refresh: async () => {} });

export function useNotifications() {
  return useContext(NotificationsContext);
}

const fmt = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function NotificationsProvider({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { id: number; notify_enabled: number };
}) {
  const [upcoming, setUpcoming] = useState<NotifItem[]>([]);
  const [toasts, setToasts] = useState<NotifItem[]>([]);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { credentials: "same-origin" });
      if (!res.ok) return;
      const data: { items: NotifItem[] } = await res.json();
      setUpcoming(data.items);

      const newItems = data.items.filter((i) => i.fire && !seenToday(i.id));
      if (newItems.length) {
        markSeen(newItems.map((i) => i.id));
        if (user.notify_enabled) fireBrowser(newItems);
        setToasts((t) => [...newItems, ...t].slice(0, 4));
      }
    } catch {
      /* ignore */
    }
  }, [user.notify_enabled]);

  useEffect(() => {
    if ("Notification" in window && user.notify_enabled) {
      Notification.requestPermission().catch(() => {});
    }

    // A primeira busca sai fora do corpo do efeito, e a flag evita atualizar
    // estado depois que o componente saiu de cena.
    let cancelled = false;
    const tick = () => {
      if (!cancelled) refresh();
    };

    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 60_000);

    return () => {
      cancelled = true;
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [refresh, user.notify_enabled]);

  const dismissToast = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  return (
    <NotificationsContext.Provider value={{ upcoming, refresh }}>
      {children}

      {/* Avisos dentro do app: canto inferior, longe do cabeçalho e das abas */}
      <div
        aria-live="polite"
        className="fixed bottom-24 sm:bottom-6 right-4 sm:right-6 z-50 flex flex-col-reverse gap-2 w-[19rem] max-w-[calc(100vw-2rem)]"
      >
        {toasts.map((n) => (
          <div
            key={n.id}
            role="status"
            className="card rise flex items-stretch overflow-hidden cursor-pointer"
            onClick={() => dismissToast(n.id)}
            style={{ boxShadow: "var(--shadow-lg)" }}
          >
            <span
              aria-hidden="true"
              className="w-1 shrink-0"
              style={{ background: n.type === "overdue" ? "var(--red)" : "var(--amber)" }}
            />
            <div className="flex-1 min-w-0 px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`chip ${n.type === "overdue" ? "chip-red" : "chip-amber"}`}
                >
                  {n.label}
                </span>
                <button
                  className="btn btn-icon !p-1 -mt-0.5 -mr-1"
                  aria-label="Dispensar aviso"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissToast(n.id);
                  }}
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              </div>
              <p className="font-semibold text-[0.875rem] mt-1.5 truncate tracking-[-0.01em]">
                {n.description}
              </p>
              <p className="t-meta num text-[0.75rem]">{fmt(n.value_cents)}</p>
            </div>
          </div>
        ))}
      </div>
    </NotificationsContext.Provider>
  );
}

function dayBucket() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
function seenToday(id: string) {
  try {
    const raw = localStorage.getItem("gf_seen") ?? "{}";
    const map = JSON.parse(raw);
    return map[dayBucket()]?.includes(id) ?? false;
  } catch {
    return false;
  }
}
function markSeen(ids: string[]) {
  try {
    const raw = localStorage.getItem("gf_seen") ?? "{}";
    const map = JSON.parse(raw);
    map[dayBucket()] = ids;
    // keep only today to avoid unbounded growth
    localStorage.setItem("gf_seen", JSON.stringify(map));
  } catch {
    /* ignore */
  }
}
function fireBrowser(items: NotifItem[]) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  items.slice(0, 1).forEach((n) => {
    try {
      new Notification("Gestor Financeiro", {
        body: `${n.label}: ${n.description} · ${fmt(n.value_cents)}`,
        icon: "/icon.svg",
      });
    } catch {
      /* ignore */
    }
  });
}