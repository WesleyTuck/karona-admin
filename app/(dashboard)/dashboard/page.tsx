"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CarFront,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { api, type AdminOverview } from "@/lib/api";
import { actionName, auditDate, auditStatus } from "@/lib/audit";

const rideStatuses = [
  ["ACCEPTED", "Aceitas", "#ff8848"],
  ["SEARCHING", "Buscando motorista", "#f2bd77"],
  ["AWAITING_PAYMENT", "Aguardando pagamento", "#bc8464"],
  ["EXPIRED", "Expiradas", "#81727a"],
  ["CANCELLED", "Canceladas", "#786b78"],
] as const;

export default function DashboardPage() {
  const [data, setData] = useState<AdminOverview>();
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<AdminOverview>("/admin/overview")
      .then(setData)
      .catch((cause: Error) => setError(cause.message));
  }, []);

  const totalRides =
    data?.rides?.reduce((total, row) => total + row._count._all, 0) ?? 0;
  const metrics = [
    {
      label: "Solicitações · 7 dias",
      value: data?.rides && totalRides,
      href: "/sob-demanda",
      icon: CarFront,
    },
    {
      label: "Motoristas em análise",
      value: data?.reviews,
      href: "/verificacoes",
      icon: ShieldCheck,
    },
    {
      label: "Repasses com falha",
      value: data?.payouts,
      href: "/recebedores",
      icon: Wallet,
    },
    {
      label: "Administradores",
      value: data?.administrators,
      href: "/usuarios",
      icon: Users,
    },
  ].filter(({ value }) => value != null);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 lg:px-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Visão geral
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Acompanhe corridas, pendências e alterações no painel.
        </p>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {!data && !error && (
        <p role="status" className="text-sm text-slate-500">
          Carregando indicadores…
        </p>
      )}
      {data && metrics.length === 0 && (
        <p className="glass p-5 text-sm text-slate-500">
          Sua conta não tem acesso aos indicadores operacionais.
        </p>
      )}
      <section
        aria-label="Indicadores"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map(({ label, value, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="glass group flex flex-col p-5 transition hover:border-[#995535]"
          >
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl bg-[#422a20] text-[#ffad80]">
                <Icon size={19} />
              </span>
              <ArrowRight
                size={16}
                className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-white"
              />
            </div>
            <p className="mt-5 text-3xl font-semibold tabular-nums">
              {value?.toLocaleString("pt-BR")}
            </p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
          </Link>
        ))}
      </section>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        {data?.rides && (
          <section className="glass p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Corridas sob demanda</h2>
            <p className="mt-1 text-sm text-slate-500">
              Solicitações dos últimos 7 dias por status atual
            </p>
            <div className="mt-6 space-y-4">
              {rideStatuses.map(([status, label, color]) => {
                const count =
                  data.rides?.find((ride) => ride.status === status)?._count
                    ._all ?? 0;
                return (
                  <div key={status}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span className="text-slate-600">{label}</span>
                      <span className="tabular-nums">{count}</span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-slate-200"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${totalRides ? (count / totalRides) * 100 : 0}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
        {data?.activity && (
          <section className="glass p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Activity size={19} className="text-[#ff9b63]" /> Atividade
                recente
              </h2>
              <Link
                href="/auditoria"
                className="text-sm font-medium text-[#ffad80] hover:underline"
              >
                Ver histórico
              </Link>
            </div>
            {data.activity.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500">
                Nenhuma operação administrativa registrada.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-200">
                {data.activity.map((event) => (
                  <li
                    key={event.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {actionName(event.action)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {auditDate(event.occurredAt)}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500">
                      {auditStatus[event.outcome]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
