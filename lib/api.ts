import { useSyncExternalStore } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";
const permissionsChanged = "admin-permissions-changed";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("admin_token");
}

export function setToken(token: string) {
  localStorage.setItem("admin_token", token);
}

export function clearToken() {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin_permissions");
  window.dispatchEvent(new Event(permissionsChanged));
}

export function setPermissions(permissions: string[]) {
  localStorage.setItem("admin_permissions", JSON.stringify(permissions));
  window.dispatchEvent(new Event(permissionsChanged));
}

function subscribePermissions(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(permissionsChanged, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(permissionsChanged, callback);
  };
}

export function useAdminPermissions(): string[] | null {
  const serialized = useSyncExternalStore(
    subscribePermissions,
    () => localStorage.getItem("admin_permissions") ?? "[]",
    () => null,
  );
  if (serialized === null) return null;
  try {
    const value: unknown = JSON.parse(serialized);
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = Array.isArray(body?.message)
      ? body.message.join(", ")
      : body?.message ?? `Erro HTTP ${res.status}`;
    throw new Error(msg);
  }

  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),

  post: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  patch: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
};

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  permissions: string[];
  createdAt: string;
}

export interface AdminUsersResponse {
  total: number;
  page: number;
  limit: number;
  pages: number;
  items: AdminUserItem[];
}

export interface CreateAdminUserPayload {
  name: string;
  email: string;
  password: string;
  permissions: string[];
}

export interface UpdateAdminUserPayload {
  name: string;
  email: string;
  password?: string;
  permissions: string[];
}

export type DriverVerificationStatus = "PENDING_VALIDATION" | "UNDER_REVIEW" | "VERIFIED";

export interface DriverVerification {
  id: string;
  userId: string;
  cpf: string | null;
  verified: boolean;
  verificationStatus: DriverVerificationStatus;
  cnhPhotoUrl: string | null;
  selfiePhotoUrl: string | null;
  vehicleModel: string;
  vehiclePlate: string;
  vehicleColor: string;
  seats: number;
  totalEarnings: number;
  acceptanceRate: number;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    cpf: string | null;
    rating: number;
    totalTrips: number;
    createdAt: string;
  };
  cnhSignedUrl?: string | null;
  selfieSignedUrl?: string | null;
}

export interface PlatformFinancialSettings {
  commissionPercent: number;
  pixGatewayFeePercent: number;
  updatedAt: string;
  updatedByAdminEmail: string | null;
}

export type UpdateFinancialSettingsPayload = Omit<
  PlatformFinancialSettings,
  "updatedAt" | "updatedByAdminEmail"
>;

/** Parâmetros da viagem sob demanda (estilo Uber). */
export interface OnDemandSettings {
  timeSurcharges: { start: string; end: string; amount: number }[];
  enabled: boolean;
  baseFare: number;
  pricePerKm: number;
  pricePerMinute: number;
  minimumFare: number;
  radiusKm: number;
  offerTimeoutSeconds: number;
  searchTimeoutSeconds: number;
  scheduledBufferMinutes: number;
  presenceTtlSeconds: number;
  updatedAt: string | null;
  updatedByAdminEmail: string | null;
}

export interface AdminAuditEvent {
  id: string;
  occurredAt: string;
  actorEmail: string;
  action: string;
  targetId: string | null;
  fields: string[];
  outcome: string;
  statusCode: number | null;
  changes: Record<string, { before: unknown; after: unknown }> | null;
}

export interface AdminOverview {
  administrators: number | null;
  reviews: number | null;
  payouts: number | null;
  rides: { status: string; _count: { _all: number } }[] | null;
  activity: Pick<AdminAuditEvent, "id" | "action" | "occurredAt" | "outcome">[] | null;
}

/** Recebedores da AppMax (motoristas que recebem split): GET /admin/recipients. */
export type RecipientStatusKey =
  | "AWAITING_FACEMATCH"
  | "ON_VERIFICATION"
  | "COMPLETED"
  | "UNKNOWN";

export interface AdminRecipientRow {
  recipientHash: string;
  status: RecipientStatusKey;
  statusLabel: string;
  appmaxStatus: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  /** Mascarado: só os 4 últimos dígitos. */
  document: string | null;
  companyName: string | null;
  /** "YYYY-MM-DD HH:MM:SS" (horário da AppMax) */
  createdAt: string | null;
  inAppmax: boolean;
  driver: {
    id: string;
    userId: string;
    name: string;
    email: string;
    personType: string;
    autoWithdraw: boolean;
  } | null;
  /** Em reais; null = ainda não aprovado (sem saldo na AppMax). */
  balance: { available: number; toRelease: number } | null;
  balanceError: string | null;
  payouts: {
    pendingCount: number;
    pendingAmount: number;
    failedCount: number;
    failedAmount: number;
    paidAmount: number;
  };
}

export interface AdminRecipientsOverview {
  generatedAt: string;
  cached: boolean;
  totals: {
    recipients: number;
    byStatus: Record<RecipientStatusKey, number>;
    available: number;
    toRelease: number;
    withAvailable: number;
    withToRelease: number;
    pendingPayoutsAmount: number;
    pendingPayoutsCount: number;
    failedPayoutsAmount: number;
    failedPayoutsCount: number;
  };
  recipients: AdminRecipientRow[];
}

/** Repasses FAILED (AppMax) com a mensagem de falha: GET /admin/recipients/failed-payouts. */
export interface AdminFailedPayoutRow {
  tripId: string;
  driver: { id: string; name: string; email: string } | null;
  netAmount: number;
  grossAmount: number;
  attempts: number;
  /** Mensagem exatamente como o job de repasse gravou. */
  lastError: string | null;
  appmaxWithdrawId: number | null;
  failure: {
    kind: string;
    title: string;
    guidance: string;
    /** A varredura ainda tenta de novo sozinha. */
    retryable: boolean;
    source: "documentacao" | "observado" | "karona";
  };
  createdAt: string;
  updatedAt: string;
}

export interface AdminFailedPayoutsOverview {
  totals: { count: number; amount: number };
  payouts: AdminFailedPayoutRow[];
}

export type UpdateOnDemandSettingsPayload = Omit<
  OnDemandSettings,
  "updatedAt" | "updatedByAdminEmail"
>;
