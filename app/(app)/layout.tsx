import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/db";
import NavBar from "@/components/NavBar";
import NotificationsProvider from "@/components/NotificationsProvider";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const settings = await getSettings();

  return (
    <NotificationsProvider
      user={user as unknown as { id: number; name: string; notify_enabled: number }}
    >
      <div className="min-h-[100dvh] flex flex-col">
        <NavBar
          userName={String(user.name)}
          role={String(user.role)}
          boxMode={String(settings.box_mode)}
        />

        <main
          id="conteudo"
          className="relative z-[2] flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-24 sm:pt-28 pb-28 sm:pb-16"
        >
          {children}
        </main>

        <footer className="relative z-[2] hidden sm:block w-full max-w-5xl mx-auto px-8 pb-10">
          <div className="pt-6 border-t border-[var(--line)] flex items-center justify-between t-meta">
            <span>Gestor Financeiro · dados guardados localmente neste dispositivo</span>
            <span className="num">{new Date().getFullYear()}</span>
          </div>
        </footer>
      </div>
    </NotificationsProvider>
  );
}
