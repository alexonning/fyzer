"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-[34rem] rise">
      <p className="t-label mb-5">Algo falhou</p>
      <h1 className="text-[1.75rem] font-semibold tracking-[-0.03em]">
        Não conseguimos carregar esta tela.
      </h1>
      <p className="t-meta mt-3 max-w-[46ch]">
        Seus lançamentos continuam salvos. Tente de novo — se insistir, reinicie o
        servidor de desenvolvimento.
      </p>

      {error.digest && (
        <p className="t-meta num text-[0.75rem] mt-4">referência {error.digest}</p>
      )}

      <button className="btn btn-primary mt-7" onClick={reset}>
        Tentar de novo
      </button>
    </div>
  );
}
