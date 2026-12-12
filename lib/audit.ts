const actions: Record<string, string> = {
  "settings.change": "Alteração de parâmetros",
  "PATCH /admin/settings/financial": "Configurações financeiras",
  "PATCH /admin/settings/on-demand": "Configurações sob demanda",
  "POST /admin/auth/register": "Cadastro de administrador",
  "PATCH /admin/users/:id": "Edição de administrador",
  "PATCH /admin/verifications/:id/approve": "Aprovação de motorista",
  "PATCH /admin/recipients/withdraw-settings": "Configurações de saque",
  "POST /admin/recipients/withdrawals/:id/reconcile": "Conciliação de saque",
  "PATCH /admin/support/tickets/:id/status": "Status de chamado",
  "POST /admin/support/tickets/:id/messages": "Resposta a chamado",
};

export const actionName = (action: string) => actions[action] ?? action;

const fields: Record<string, string> = {
  commissionPercent: "Comissão da plataforma",
  pixGatewayFeePercent: "Taxa do gateway Pix",
  withdrawFee: "Taxa de saque",
  minimumWithdrawAmount: "Valor mínimo de saque",
  specialWithdrawMinimum: "Valor mínimo de saque especial",
  onDemandEnabled: "Corridas sob demanda",
  onDemandBaseFare: "Tarifa base",
  onDemandPricePerKm: "Valor por quilômetro",
  onDemandPricePerMinute: "Valor por minuto",
  onDemandMinimumFare: "Tarifa mínima",
  onDemandTimeSurcharges: "Adicionais por horário",
  onDemandRadiusKm: "Raio inicial",
  onDemandOfferTimeoutSeconds: "Tempo por motorista",
  onDemandSearchTimeoutSeconds: "Tempo total de busca",
  onDemandScheduledBufferMinutes: "Intervalo antes de carona agendada",
  onDemandPresenceTtlSeconds: "Validade da última posição",
};

export const auditField = (field: string) => fields[field] ?? field;

export const auditStatus: Record<string, string> = {
  STARTED: "Sem confirmação",
  SUCCEEDED: "Concluída",
  FAILED: "Falhou",
};

const localDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export const auditDate = (date: string) => localDate.format(new Date(date));
