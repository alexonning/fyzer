import Link from "next/link";

export const metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <main
      id="conteudo"
      className="relative z-[2] min-h-[100dvh] flex items-center justify-center p-6"
    >
      <div className="max-w-[34rem] w-full rise">
        <p className="num t-label mb-6">Erro 404</p>
        <h1 className="t-display">Esta página não existe.</h1>
        <p className="t-meta mt-4 max-w-[46ch]">
          O endereço pode ter mudado ou o lançamento que você procurava foi excluído.
          O caixa continua intacto.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/" className="btn btn-primary">
            Voltar ao início
          </Link>
          <Link href="/lancamentos" className="btn btn-ghost">
            Ver lançamentos
          </Link>
        </div>
      </div>
    </main>
  );
}
