"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { api } from "@/lib/api";

const money = z.coerce.number()
  .min(0, "Informe um valor maior ou igual a zero.")
  .max(1000000, "O valor máximo é R$ 1.000.000,00.")
  .multipleOf(0.01, "Use no máximo duas casas decimais.");
const schema = z.object({ minimumWithdrawAmount: money, withdrawFee: money })
  .refine((value) => value.minimumWithdrawAmount >= value.withdrawFee, {
    path: ["minimumWithdrawAmount"],
    message: "O mínimo de saque deve ser maior ou igual à taxa estimada.",
  });
type Settings = z.output<typeof schema>;
const endpoint = "/admin/recipients/withdraw-settings";

export default function WithdrawalSettings() {
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<z.input<typeof schema>, unknown, Settings>({ resolver: zodResolver(schema) });

  useEffect(() => {
    let active = true;
    api.get<Settings>(endpoint).then((data) => {
      if (!active) return;
      reset(data);
      setLoaded(true);
    }).catch((error: unknown) => {
      if (active) setLoadError(error instanceof Error ? error.message : "Erro ao carregar regras de saque.");
    });
    return () => { active = false; };
  }, [reset]);

  async function save(data: Settings) {
    setSaveError("");
    setSaved(false);
    try {
      const updated = await api.patch<Settings>(endpoint, data);
      reset(updated);
      setSaved(true);
    } catch (error: unknown) {
      setSaveError(error instanceof Error ? error.message : "Erro ao salvar regras de saque.");
    }
  }

  return (
    <section aria-labelledby="withdrawal-settings-title" className="mt-8">
      <h2 id="withdrawal-settings-title" className="text-xl font-semibold text-slate-800">Saques</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">Defina o saldo disponível mínimo para o motorista solicitar um saque.</p>
      {loadError ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
      ) : !loaded ? (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" />Carregando regras de saque...</p>
      ) : (
        <form onSubmit={handleSubmit(save)} onChange={() => setSaved(false)} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          <fieldset disabled={isSubmitting} className="space-y-5 disabled:opacity-60">
            <div>
              <label htmlFor="minimum-withdraw" className="mb-1 block text-sm font-medium text-slate-700">Valor mínimo de saque (R$)</label>
              <input id="minimum-withdraw" type="number" required min="0" max="1000000" step="0.01" inputMode="decimal"
                {...register("minimumWithdrawAmount")} aria-invalid={!!errors.minimumWithdrawAmount} aria-describedby="minimum-withdraw-error"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <p id="minimum-withdraw-error" className="mt-1 text-xs text-red-600">{errors.minimumWithdrawAmount?.message}</p>
            </div>
            <div>
              <label htmlFor="withdraw-fee" className="mb-1 block text-sm font-medium text-slate-700">Taxa estimada de saque (R$)</label>
              <input id="withdraw-fee" type="number" required min="0" max="1000000" step="0.01" inputMode="decimal"
                {...register("withdrawFee")} aria-invalid={!!errors.withdrawFee} aria-describedby="withdraw-fee-hint withdraw-fee-error"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <p id="withdraw-fee-hint" className="mt-1 text-xs text-slate-500">Estimativa exibida ao motorista. Este campo não altera a taxa cobrada pela AppMax nem cria uma cobrança adicional.</p>
              <p id="withdraw-fee-error" className="mt-1 text-xs text-red-600">{errors.withdrawFee?.message}</p>
            </div>
          </fieldset>
          {saveError && <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={16} />{saveError}</p>}
          {saved && <p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={16} />Regras de saque salvas com sucesso.</p>}
          <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
            {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {isSubmitting ? "Salvando..." : "Salvar regras de saque"}
          </button>
        </form>
      )}
    </section>
  );
}
