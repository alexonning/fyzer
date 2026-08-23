import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isDevelopment } from "@/lib/env";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  // Quem já tem sessão válida não precisa ver o formulário.
  if (await getCurrentUser()) redirect("/");

  return (
    <Suspense>
      <LoginForm showDemoHint={isDevelopment} />
    </Suspense>
  );
}
