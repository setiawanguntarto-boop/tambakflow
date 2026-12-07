import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const API_BASE = (import.meta.env.VITE_ODOO_API_BASE || "").replace(/\/$/, "");
// SECURITY (WP-D1): API keys are NEVER bundled in browser JS. All /api/v1/aqua/* requests
// go through the Node BFF (server/index.mjs) or Vite dev proxy, which injects server-side AQUA_API_KEY.
export const ODOO_WEB_URL = import.meta.env.VITE_ODOO_WEB_URL || "http://localhost:8079";
export const ODOO_PORTAL_URL = (import.meta.env.VITE_ODOO_PORTAL_URL || "http://127.0.0.1:8079").replace(/\/$/, "");
const ODOO_CYCLE_LIST_URL = `${ODOO_WEB_URL}/odoo/action-aqua_core_ledger.aqua_pond_cycle_action`;

export function odooCycleUrl(cycleId?: number | false): string {
  if (typeof cycleId === "number" && Number.isInteger(cycleId) && cycleId > 0) {
    return `${ODOO_CYCLE_LIST_URL}/${cycleId}`;
  }
  return ODOO_CYCLE_LIST_URL;
}

export const IS_API_KEY_CONFIGURED = true;

function buildHeaders(extra?: Record<string, string>): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(extra || {}),
  };
}

export class BffAuthRequiredError extends Error {
  constructor(message = "Session required") {
    super(message);
    this.name = "BffAuthRequiredError";
  }
}

export async function bffLogin(login: string, password: string): Promise<{ authenticated: boolean; user?: { uid: number; name: string; username: string } }> {
  const res = await fetch(`${API_BASE}/api/bff/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Sign-in failed (HTTP ${res.status})`);
  }
  return data;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: buildHeaders(init?.headers as Record<string, string> | undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    throw new BffAuthRequiredError(data?.message || "Authentication required");
  }
  if (!res.ok && res.status !== 422) {
    throw new Error(data?.message || `HTTP ${res.status} on ${path}`);
  }
  return data as T;
}

export interface AquaAlertItem {
  id: number;
  name: string;
  date: string;
  alert_type: string;
  severity: "info" | "warning" | "critical";
  description: string;
  state: string;
}

export interface AquaPondSummary {
  id: number;
  cycle_id?: number | false;
  pond_id?: number | false;
  cycle_name: string;
  code: string;
  name: string;
  site_code: string;
  area_m2: number;
  state: "draft" | "prep" | "stocked" | "growing" | "partial_harvest" | "closed" | "cancelled";
  state_label: string;
  doc_days: number;
  prep_day: number;
  initial_pl_qty: number;
  est_survival_pct: number;
  est_abw_gr: number;
  est_biomass_kg: number;
  harvested_kg_total: number;
  feed_kg_total: number;
  efcr: number;
  wip_valuation_idr: number;
  hpp_per_kg: number;
  open_alert_count: number;
  critical_alert_count: number;
  facility_health: "none" | "green" | "amber" | "red";
  facility_state: string;
  facility_name: string;
  alerts: AquaAlertItem[];
}

export interface AquaDashboardResponse {
  site_code: string;
  site_name: string;
  currency_symbol: string;
  kpis: {
    total_wip_idr: number;
    avg_hpp_per_kg: number;
    active_ponds: number;
    total_ponds: number;
    active_alerts_count: number;
    critical_alerts_count: number;
    scf_disbursed_idr: number;
    scf_held_idr: number;
    scf_principal_outstanding_idr: number;
  };
  ponds: AquaPondSummary[];
}

export interface JournalLineItem {
  id: number;
  date: string;
  move_name: string;
  ref: string;
  account_code: string;
  account_name: string;
  label: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface WipTimelinePoint {
  date: string;
  doc: number;
  cumulative_wip_idr: number;
  projected_value_idr: number;
}

export interface OverheadLineItem {
  id: number;
  pool_name: string;
  date_from: string;
  date_to: string;
  rate: number;
  area_m2: number;
  dpp_days: number;
  weight: number;
  share_pct: number;
  bl_alloc: number;
  btl_alloc: number;
  total_alloc: number;
  is_idle: boolean;
  target_account_code: string;
  target_account_name: string;
}

export interface HarvestEventItem {
  id: number;
  name: string;
  date: string;
  harvest_type: "partial" | "total";
  state: string;
  harvested_kg: number;
  size_count: number;
  unit_price: number;
  revenue_amount: number;
  hpp_amount: number;
  hpp_per_kg: number;
  reanchor_amount: number;
  fv_adjust_amount: number;
  invoice_name: string;
}

export interface PondLedgerResponse {
  pond: {
    code: string;
    name: string;
    cycle_name: string;
    area_m2: number;
    state: string;
    doc_days: number;
    initial_pl_qty: number;
    est_survival_pct: number;
    est_abw_gr: number;
    est_biomass_kg: number;
    feed_kg_total: number;
    harvested_kg_total: number;
    efcr: number;
    wip_valuation_idr: number;
    hpp_per_kg: number;
    projected_harvest_value_idr: number;
  };
  journal_lines: JournalLineItem[];
  wip_timeline: WipTimelinePoint[];
  overhead_lines: OverheadLineItem[];
  harvests: HarvestEventItem[];
}

export interface ScfTrancheItem {
  id: number;
  sequence: number;
  name: string;
  milestone_doc: number;
  amount: number;
  disbursement_mode?: "sapronak_input" | "supplier_ap" | "cash";
  supplier_name?: string;
  input_qty?: number;
  state: "locked" | "eligible" | "disbursed" | "held" | "cancelled";
  hold_reason: string;
  disbursed_date: string;
  move_name: string;
}

export interface ScfWaterfallMove {
  move_name: string;
  date: string;
  ref: string;
  escrow_total: number;
  claim_deducted?: number;
  principal_repaid: number;
  margin_repaid: number;
  farm_residual: number;
}

export interface CreditScorePillar {
  key: string;
  label: string;
  points: number;
  max: number;
}

export interface ScfFacilityItem {
  id: number;
  name: string;
  cycle_id?: number | false;
  pond_id?: number | false;
  pond_code: string;
  cycle_name: string;
  cycle_state: string;
  doc_days: number;
  lender_name: string;
  offtaker_name?: string;
  limit_amount: number;
  recommended_limit_idr?: number;
  credit_score?: number;
  credit_grade?: "A" | "B" | "C" | "D";
  credit_score_pillars?: CreditScorePillar[];
  history_imputed?: boolean;
  wip_valuation_idr?: number;
  biological_ltv_pct?: number;
  ltv_basis?: "measured" | "settled" | "no_wip";
  amber_ltv_pct?: number;
  max_ltv_pct?: number;
  ltv_status?: "green" | "amber" | "red";
  margin_rate_annual: number;
  target_efcr_max: number;
  total_disbursed: number;
  principal_outstanding: number;
  margin_outstanding: number;
  total_outstanding: number;
  health: "green" | "amber" | "red";
  state: "draft" | "active" | "settled" | "defaulted";
  tranches: ScfTrancheItem[];
  waterfall_moves: ScfWaterfallMove[];
}

export interface ScfFacilitiesResponse {
  facilities: ScfFacilityItem[];
}

export interface MarketplaceListing {
  id: number;
  name: string;
  state: "published" | "funded" | "active" | "closed" | "defaulted" | string;
  pond_code: string;
  cycle_name: string;
  cycle_state: string;
  prep_day: number;
  doc_days: number;
  requested_amount: number;
  pledged_amount: number;
  remaining_amount: number;
  lender_count: number;
  min_ticket: number;
  max_ticket_pct: number;
  terms_hash: string;
  terms_hash_short: string;
  snapshot_schema_version: number;
  funding_deadline: string | null;
  has_facility: boolean;
  is_affiliated_originator?: boolean;
  spoke_name?: string;
  portal_path: string;
}

export interface MarketplaceListingsResult {
  listings: MarketplaceListing[];
  marketplaceAvailable: boolean;
}

export interface WaWebhookPayload {
  phone: string;
  text: string;
  message_id?: string;
}

export interface WaWebhookResponse {
  status: "processed" | "rejected" | "duplicate" | "error" | "unauthorized";
  message: string;
  record_id?: number;
  pond_code?: string;
  log_id?: number | false;
  log_name?: string;
  wip_amount?: number;
  move_refs?: string[];
  credit_account_codes?: string[];
  harvest_id?: number | false;
  harvest_name?: string;
  harvest_state?: string;
  alert_id?: number | false;
  alert_name?: string;
  alert_severity?: string;
  alert_description?: string;
}

export function formatIDR(value: number | undefined | null): string {
  const num = Number(value || 0);
  return `Rp ${Math.round(num).toLocaleString("id-ID")}`;
}

export function useAquaDashboard() {
  return useQuery<AquaDashboardResponse>({
    queryKey: ["aqua-dashboard"],
    queryFn: () => apiFetch<AquaDashboardResponse>("/api/v1/aqua/dashboard"),
    refetchInterval: 15000,
  });
}

export function usePondLedger(pondCode: string | null) {
  return useQuery<PondLedgerResponse>({
    queryKey: ["aqua-ledger", pondCode],
    queryFn: () => apiFetch<PondLedgerResponse>(`/api/v1/aqua/pond/${encodeURIComponent(pondCode!)}/ledger`),
    enabled: Boolean(pondCode),
  });
}

export function useScfFacilities() {
  return useQuery<ScfFacilitiesResponse>({
    queryKey: ["aqua-scf"],
    queryFn: () => apiFetch<ScfFacilitiesResponse>("/api/v1/aqua/scf/facilities"),
    refetchInterval: 15000,
  });
}

export function useMarketplaceListings() {
  return useQuery<MarketplaceListingsResult>({
    queryKey: ["aqua-marketplace-listings"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/v1/aqua/marketplace/listings`, {
        credentials: "include",
        headers: buildHeaders(),
      });
      if (res.status === 404) {
        return { listings: [], marketplaceAvailable: false };
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || `HTTP ${res.status} on /api/v1/aqua/marketplace/listings`);
      }
      return {
        listings: Array.isArray(data?.listings) ? (data.listings as MarketplaceListing[]) : [],
        marketplaceAvailable: true,
      };
    },
    refetchInterval: 15000,
    retry: false,
  });
}

export function useSendWaCommand() {
  const queryClient = useQueryClient();
  return useMutation<WaWebhookResponse, Error, WaWebhookPayload>({
    mutationFn: (payload) =>
      apiFetch<WaWebhookResponse>("/api/v1/aqua/wa-webhook", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aqua-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["aqua-ledger"] });
      queryClient.invalidateQueries({ queryKey: ["aqua-scf"] });
      queryClient.invalidateQueries({ queryKey: ["aqua-marketplace-listings"] });
    },
  });
}
