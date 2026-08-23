"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Trash2, X } from "lucide-react";
import { createTag, deleteTag } from "@/app/actions/tags";
import type { TagWithUsage } from "@/lib/tags";

export default function TagsPanel({ tags }: { tags: TagWithUsage[] }) {
  const [createState, createAction, creating] = useActionState(createTag, null);
  const [deleteState, deleteAction] = useActionState(deleteTag, null);
  const [confirming, setConfirming] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Campo limpo depois de criar: a lista abaixo já confirma o que foi salvo.
  useEffect(() => {
    if (createState?.ok) formRef.current?.reset();
  }, [createState]);

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="t-title">Tags</h2>
      <p className="t-meta mt-1 mb-5 max-w-[52ch]">
        Etiquetas livres para marcar lançamentos — quem lança escolhe entre as que
        você criar aqui, e todo mundo pode filtrar por elas.
      </p>

      {tags.length === 0 ? (
        <p className="t-meta">Nenhuma tag criada ainda.</p>
      ) : (
        <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="text-[0.9375rem] font-medium truncate">{tag.name}</p>
                <p className="t-meta">
                  {tag.movements === 0 ? (
                    "sem lançamentos"
                  ) : (
                    <>
                      em <span className="num">{tag.movements}</span>{" "}
                      {tag.movements === 1 ? "lançamento" : "lançamentos"}
                    </>
                  )}
                </p>
              </div>

              {confirming === tag.id ? (
                <div className="flex items-center gap-0.5 shrink-0">
                  <form action={deleteAction}>
                    <input type="hidden" name="id" value={tag.id} />
                    <button className="btn btn-danger !py-1.5 !px-2.5 !text-[0.75rem]">
                      Excluir
                    </button>
                  </form>
                  <button
                    type="button"
                    className="btn btn-icon"
                    onClick={() => setConfirming(null)}
                    aria-label={`Cancelar exclusão de ${tag.name}`}
                  >
                    <X size={15} strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-icon shrink-0 hover:!text-[var(--red)]"
                  onClick={() => setConfirming(tag.id)}
                  aria-label={`Excluir ${tag.name}`}
                  title="Excluir tag"
                >
                  <Trash2 size={15} strokeWidth={1.75} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {deleteState?.error && (
        <p className="form-error mt-4" role="alert">
          {deleteState.error}
        </p>
      )}

      <form ref={formRef} action={createAction} className="mt-5 space-y-3">
        {createState?.error && (
          <p className="form-error" role="alert">
            {createState.error}
          </p>
        )}

        <div>
          <label className="field-label" htmlFor="tag-name">
            Nova tag
            <span className="font-normal text-[var(--fg-ter)]"> · até 24 caracteres</span>
          </label>
          <div className="flex gap-2">
            <input
              id="tag-name"
              name="name"
              className="input"
              maxLength={24}
              placeholder="Viagem, Casa, Cartão…"
              required
            />
            <button className="btn btn-primary shrink-0" disabled={creating}>
              {creating ? "Criando…" : "Criar"}
            </button>
          </div>
        </div>
      </form>

      <p className="t-meta mt-3">
        Excluir uma tag não apaga lançamento nenhum: eles apenas deixam de exibi-la.
      </p>
    </section>
  );
}
