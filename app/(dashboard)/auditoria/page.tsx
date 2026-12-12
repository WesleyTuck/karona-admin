"use client";

import { useEffect, useState } from "react";
import AccessGuard from "@/components/access-guard";
import { api, type AdminAuditEvent } from "@/lib/api";
import { actionName, auditDate, auditField, auditStatus } from "@/lib/audit";

type AuditPage = { items: AdminAuditEvent[]; nextCursor: string | null };

function AuditHistory() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState({ actor: "", cursor: "" });
  const [page, setPage] = useState<AuditPage>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams();
    if (filter.actor) query.set("actor", filter.actor);
    if (filter.cursor) query.set("cursor", filter.cursor);
    api
      .get<AuditPage>(`/admin/audit?${query}`)
      .then((result) => {
        if (active) setPage(result);
      })
      .catch((cause: Error) => {
        if (active) setError(cause.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  function load(actor: string, cursor = "") {
    setLoading(true);
    setError("");
    setPage(undefined);
    setFilter({ actor, cursor });
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 lg:px-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Auditoria
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Histórico de operações administrativas no horário de Brasília.
        </p>
      </header>
      <section className="glass overflow-hidden">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            load(search.trim());
          }}
          className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-5"
        >
          <label className="grid w-full gap-1.5 text-sm sm:w-80">
            E-mail do responsável
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={254}
              className="w-full"
              placeholder="Buscar por e-mail"
            />
          </label>
          <button
            type="submit"
            className="min-h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Buscar
          </button>
        </form>
        {loading && (
          <p role="status" className="p-5 text-sm text-slate-500">
            Carregando histórico…
          </p>
        )}
        {error && (
          <p role="alert" className="p-5 text-sm text-red-600">
            {error}
          </p>
        )}
        {page?.items.length === 0 && (
          <p className="p-5 text-sm text-slate-500">
            Nenhum evento encontrado.
          </p>
        )}
        {page && page.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-500">
                <tr>
                  {[
                    "Data e hora",
                    "Responsável",
                    "Operação",
                    "Resultado",
                    "Detalhes",
                  ].map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className="px-5 py-3 font-medium"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {page.items.map((event) => (
                  <tr key={event.id} className="align-top">
                    <td className="whitespace-nowrap px-5 py-4">
                      {auditDate(event.occurredAt)}
                    </td>
                    <td className="px-5 py-4">{event.actorEmail}</td>
                    <td className="min-w-44 px-5 py-4">
                      {actionName(event.action)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={
                          event.outcome === "SUCCEEDED"
                            ? "text-emerald-600"
                            : event.outcome === "FAILED"
                              ? "text-red-600"
                              : "text-slate-500"
                        }
                      >
                        {auditStatus[event.outcome]}
                      </span>
                    </td>
                    <td className="min-w-44 px-5 py-4">
                      <details className="text-slate-500">
                        <summary className="cursor-pointer text-[#ffad80]">
                          Ver detalhes
                        </summary>
                        <dl className="mt-2 space-y-1 text-xs">
                          <div>
                            <dt className="inline">Evento </dt>
                            <dd className="inline break-all">{event.id}</dd>
                          </div>
                          {event.targetId && (
                            <div>
                              <dt className="inline">Alvo </dt>
                              <dd className="inline break-all">
                                {event.targetId}
                              </dd>
                            </div>
                          )}
                          {event.statusCode && (
                            <div>
                              <dt className="inline">Resposta </dt>
                              <dd className="inline">
                                HTTP {event.statusCode}
                              </dd>
                            </div>
                          )}
                          {!event.changes && event.fields.length > 0 && (
                            <div>
                              <dt className="inline">Campos </dt>
                              <dd className="inline">
                                {event.fields.join(", ")}
                              </dd>
                            </div>
                          )}
                        </dl>
                        {event.changes && (
                          <div className="mt-3 space-y-2 text-xs">
                            {Object.entries(event.changes).map(
                              ([field, change]) => (
                                <div
                                  key={field}
                                  className="rounded-md bg-slate-100 p-2"
                                >
                                  <p className="font-medium text-slate-700">
                                    {auditField(field)}
                                  </p>
                                  <p className="break-all">
                                    Antes: {JSON.stringify(change.before)}
                                  </p>
                                  <p className="break-all">
                                    Depois: {JSON.stringify(change.after)}
                                  </p>
                                </div>
                              ),
                            )}
                          </div>
                        )}
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {(filter.cursor || page?.nextCursor) && (
          <div className="flex gap-3 border-t border-slate-200 p-5">
            {filter.cursor && (
              <button
                type="button"
                onClick={() => load(filter.actor)}
                className="text-sm text-[#ffad80] hover:underline"
              >
                Voltar ao início
              </button>
            )}
            {page?.nextCursor && (
              <button
                type="button"
                onClick={() => load(filter.actor, page.nextCursor ?? "")}
                className="ml-auto text-sm text-[#ffad80] hover:underline"
              >
                Próxima página
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function AuditHistoryPage() {
  return (
    <AccessGuard permission="MANAGE_SETTINGS">
      <AuditHistory />
    </AccessGuard>
  );
}
