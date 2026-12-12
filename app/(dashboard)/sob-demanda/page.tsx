"use client";

import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Clock, Plus, Save, Trash2 } from "lucide-react";
import { api, type OnDemandSettings } from "@/lib/api";
import AccessGuard from "@/components/access-guard";

const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const money = z
  .number({ error: "Informe um valor" })
  .min(0, "Use um valor positivo ou zero");
const surcharge = z.object({
  start: z.string().regex(clock, "Informe a hora inicial"),
  end: z.string().regex(clock, "Informe a hora final"),
  amount: money
    .min(0.01, "Mínimo de R$ 0,01")
    .max(10000, "Máximo de R$ 10.000"),
});

const schema = z
  .object({
    enabled: z.boolean(),
    baseFare: money,
    pricePerKm: money,
    pricePerMinute: money,
    minimumFare: money,
    radiusKm: z
      .number()
      .min(0.5, "Mínimo de 0,5 km")
      .max(50, "Máximo de 50 km"),
    offerTimeoutSeconds: z.number().int().min(5).max(120),
    searchTimeoutSeconds: z.number().int().min(30).max(1800),
    scheduledBufferMinutes: z.number().int().min(0).max(240),
    presenceTtlSeconds: z.number().int().min(15).max(600),
    timeSurcharges: z.array(surcharge).max(24),
  })
  .superRefine((values, context) => {
    if (values.searchTimeoutSeconds < values.offerTimeoutSeconds) {
      context.addIssue({
        code: "custom",
        path: ["searchTimeoutSeconds"],
        message: "Deve ser maior ou igual ao tempo por motorista",
      });
    }
    const occupied = new Set<number>();
    values.timeSurcharges.forEach(({ start, end, amount }, index) => {
      if (Number(amount.toFixed(2)) !== amount) {
        context.addIssue({
          code: "custom",
          path: ["timeSurcharges", index, "amount"],
          message: "Use até duas casas decimais",
        });
      }
      if (!clock.test(start) || !clock.test(end)) return;
      const first = minutes(start);
      const last = minutes(end);
      if (first === last) {
        context.addIssue({
          code: "custom",
          path: ["timeSurcharges", index, "end"],
          message: "Escolha um fim diferente do início",
        });
        return;
      }
      let overlaps = false;
      for (let minute = first; minute !== last; minute = (minute + 1) % 1440) {
        overlaps ||= occupied.has(minute);
        occupied.add(minute);
      }
      if (overlaps) {
        context.addIssue({
          code: "custom",
          path: ["timeSurcharges", index, "start"],
          message: "Esta faixa sobrepõe outra",
        });
      }
    });
  });

type Values = z.infer<typeof schema>;
type NumericKey = Exclude<keyof Values, "enabled" | "timeSurcharges">;

const tariffFields = [
  ["baseFare", "Tarifa base (R$)", "0.01"],
  ["pricePerKm", "Valor por quilômetro (R$)", "0.01"],
  ["pricePerMinute", "Valor por minuto (R$)", "0.01"],
  ["minimumFare", "Tarifa mínima (R$)", "0.01"],
] as const;

const dispatchFields = [
  [
    "radiusKm",
    "Raio inicial (km)",
    "0.1",
    "Distância para a busca pelo motorista mais próximo.",
  ],
  [
    "offerTimeoutSeconds",
    "Tempo por motorista (s)",
    "1",
    "Prazo individual para aceitar a corrida.",
  ],
  [
    "searchTimeoutSeconds",
    "Tempo total de busca (s)",
    "1",
    "Após esse prazo, o pedido expira.",
  ],
  [
    "scheduledBufferMinutes",
    "Intervalo antes de carona agendada (min)",
    "1",
    "Motoristas com carona próxima ficam indisponíveis.",
  ],
  [
    "presenceTtlSeconds",
    "Validade da última posição (s)",
    "1",
    "Define por quanto tempo a posição mantém o motorista disponível.",
  ],
] as const;

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const localClock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Sao_Paulo",
});
const round = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

function minutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function RideSettings() {
  const [settings, setSettings] = useState<OnDemandSettings>();
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState(false);
  const [distance, setDistance] = useState("10");
  const [duration, setDuration] = useState("20");
  const [time, setTime] = useState(() => localClock.format(new Date()));

  const {
    register,
    reset,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { timeSurcharges: [] },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "timeSurcharges",
  });
  const draft = useWatch({ control });

  useEffect(() => {
    api
      .get<OnDemandSettings>("/admin/settings/on-demand")
      .then((data) => {
        setSettings(data);
        reset({ ...data, timeSurcharges: data.timeSurcharges ?? [] });
      })
      .catch((error: Error) => setLoadError(error.message));
  }, [reset]);

  async function save(values: Values) {
    if (!settings) return;
    setSubmitError("");
    setSuccess(false);
    try {
      const previous = {
        ...settings,
        timeSurcharges: settings.timeSurcharges ?? [],
      };
      const changes = Object.fromEntries(
        (Object.keys(values) as (keyof Values)[])
          .filter(
            (key) =>
              JSON.stringify(values[key]) !== JSON.stringify(previous[key]),
          )
          .map((key) => [key, values[key]]),
      );
      const updated = await api.patch<OnDemandSettings>(
        "/admin/settings/on-demand",
        changes,
      );
      setSettings(updated);
      reset(updated);
      setSuccess(true);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Erro ao salvar as configurações",
      );
    }
  }

  const subtotal = round(
    round(draft.baseFare || 0) +
      round(Math.max(0, Number(distance)) * (draft.pricePerKm || 0)) +
      round(Math.max(0, Number(duration)) * (draft.pricePerMinute || 0)),
  );
  const fare = Math.max(subtotal, draft.minimumFare || 0);
  const simulationMinute = minutes(time);
  const active = draft.timeSurcharges?.find((rule) => {
    if (
      !rule?.start ||
      !rule.end ||
      !clock.test(rule.start) ||
      !clock.test(rule.end)
    )
      return false;
    const start = minutes(rule.start);
    const end = minutes(rule.end);
    return start < end
      ? simulationMinute >= start && simulationMinute < end
      : start > end && (simulationMinute >= start || simulationMinute < end);
  });
  const extra = Math.max(0, active?.amount || 0);

  function numberField(
    key: NumericKey,
    label: string,
    step: string,
    hint?: string,
  ) {
    return (
      <div key={key} className="grid content-start gap-1.5">
        <label htmlFor={key} className="text-sm font-medium">
          {label}
        </label>
        <input
          id={key}
          type="number"
          min="0"
          step={step}
          {...register(key, { valueAsNumber: true })}
          aria-invalid={!!errors[key]}
          aria-describedby={`${key}-description`}
        />
        <p
          id={`${key}-description`}
          className={
            errors[key] ? "text-xs text-red-600" : "text-xs text-slate-500"
          }
        >
          {errors[key]?.message ?? hint}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 lg:px-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Viagem sob demanda
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Configure tarifas e a busca por motoristas.
        </p>
        {settings?.updatedByAdminEmail && settings.updatedAt && (
          <p className="mt-2 text-xs text-slate-500">
            Última alteração em{" "}
            {new Date(settings.updatedAt).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
            })}{" "}
            por {settings.updatedByAdminEmail}
          </p>
        )}
      </header>

      {loadError && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
          {loadError}
        </p>
      )}
      {!settings && !loadError && (
        <p role="status" className="text-slate-500">
          Carregando configurações…
        </p>
      )}
      {settings && (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <form
            noValidate
            onSubmit={handleSubmit(save)}
            className="grid min-w-0 gap-5"
          >
            <label className="glass flex items-center gap-3 p-5">
              <input
                type="checkbox"
                className="size-4"
                {...register("enabled")}
              />
              <span>
                <span className="block font-semibold">
                  Aceitar corridas sob demanda
                </span>
                <span className="text-sm text-slate-500">
                  Controla a disponibilidade desta modalidade no aplicativo.
                </span>
              </span>
            </label>

            <section className="glass grid gap-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Tarifa da corrida</h2>
                <a
                  href="#simulador"
                  className="text-sm text-[#ffad80] hover:underline xl:hidden"
                >
                  Ver simulador
                </a>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {tariffFields.map(([key, label, step]) =>
                  numberField(key, label, step),
                )}
              </div>
            </section>

            <section className="glass grid gap-4 p-5">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Clock size={19} className="text-[#ff9b63]" /> Adicionais por
                  horário
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Faixas diárias no horário de Brasília. O adicional é somado
                  após a tarifa mínima. Uma faixa como 22:00–06:00 atravessa a
                  meia-noite.
                </p>
              </div>
              {fields.length === 0 && (
                <p className="text-sm text-slate-500">
                  Nenhuma faixa cadastrada.
                </p>
              )}
              {fields.map((field, index) => (
                <fieldset
                  key={field.id}
                  className="grid gap-3 rounded-xl border border-slate-200 px-3 pb-3 pt-1 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-start"
                >
                  <legend className="px-2 text-sm font-medium">
                    Faixa {index + 1}
                  </legend>
                  <label className="grid gap-1 text-sm">
                    Início
                    <input
                      type="time"
                      {...register(`timeSurcharges.${index}.start`)}
                      aria-invalid={!!errors.timeSurcharges?.[index]?.start}
                    />
                    {errors.timeSurcharges?.[index]?.start && (
                      <span className="text-xs text-red-600">
                        {errors.timeSurcharges[index]?.start?.message}
                      </span>
                    )}
                  </label>
                  <label className="grid gap-1 text-sm">
                    Fim
                    <input
                      type="time"
                      {...register(`timeSurcharges.${index}.end`)}
                      aria-invalid={!!errors.timeSurcharges?.[index]?.end}
                    />
                    {errors.timeSurcharges?.[index]?.end && (
                      <span className="text-xs text-red-600">
                        {errors.timeSurcharges[index]?.end?.message}
                      </span>
                    )}
                  </label>
                  <label className="grid gap-1 text-sm">
                    Adicional (R$)
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      {...register(`timeSurcharges.${index}.amount`, {
                        valueAsNumber: true,
                      })}
                      aria-invalid={!!errors.timeSurcharges?.[index]?.amount}
                    />
                    {errors.timeSurcharges?.[index]?.amount && (
                      <span className="text-xs text-red-600">
                        {errors.timeSurcharges[index]?.amount?.message}
                      </span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={`Remover faixa ${index + 1}`}
                    className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-red-600 hover:bg-red-50 sm:mt-6"
                  >
                    <Trash2 size={16} />
                    <span className="sm:sr-only">Remover</span>
                  </button>
                </fieldset>
              ))}
              <button
                type="button"
                disabled={fields.length >= 24}
                onClick={() =>
                  append({ start: "22:00", end: "06:00", amount: 0 })
                }
                className="flex min-h-10 w-fit items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-[#ffad80] hover:bg-slate-100 disabled:opacity-50"
              >
                <Plus size={16} /> Adicionar faixa
              </button>
            </section>

            <section className="glass grid gap-4 p-5">
              <h2 className="text-lg font-semibold">
                Busca e disponibilidade de motoristas
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {dispatchFields.map(([key, label, step, hint]) =>
                  numberField(key, label, step, hint),
                )}
              </div>
            </section>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isSubmitting || !isDirty}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Save size={16} />{" "}
                {isSubmitting ? "Salvando…" : "Salvar alterações"}
              </button>
              {isDirty && (
                <span className="text-sm text-slate-500">
                  Alterações pendentes
                </span>
              )}
              {submitError && (
                <p role="alert" className="text-sm text-red-600">
                  {submitError}
                </p>
              )}
              {success && !isDirty && (
                <p role="status" className="text-sm text-emerald-600">
                  Configurações salvas.
                </p>
              )}
            </div>
          </form>

          <aside
            id="simulador"
            className="glass scroll-mt-24 p-5 xl:sticky xl:top-6"
          >
            <h2 className="text-lg font-semibold">Simulador de tarifa</h2>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-1 text-sm">
                Distância (km)
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={distance}
                  onChange={(event) => setDistance(event.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm">
                Duração (min)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm">
                Horário de solicitação
                <input
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                />
              </label>
            </div>
            <dl className="mt-5 grid gap-2 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Tarifa calculada</dt>
                <dd>{brl.format(fare)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Adicional</dt>
                <dd>{brl.format(extra)}</dd>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <dt>Preço estimado</dt>
                <dd className="text-xl font-semibold text-[#ffad80]">
                  {brl.format(round(fare + extra))}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function SobDemandaPage() {
  return (
    <AccessGuard permission="MANAGE_SETTINGS">
      <RideSettings />
    </AccessGuard>
  );
}
