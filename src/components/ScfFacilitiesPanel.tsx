import { AlertTriangle, CheckCircle2, ExternalLink, Landmark, Lock, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import CostLtvCell from "@/components/scf/CostLtvCell";
import IllustrativeGradeBadge from "@/components/scf/IllustrativeGradeBadge";
import TelemetryFootnote from "@/components/scf/TelemetryFootnote";
import { ProvenanceBadge } from "@/components/ProvenanceBadge";
import { formatIDR, odooCycleUrl, useScfFacilities } from "@/lib/odooClient";

const WATERFALL_STEPS = [
  { label: "Escrow", code: "11120" },
  { label: "0 Claims", code: "41190" },
  { label: "1 Principal", code: "21120" },
  { label: "2 Margin", code: "21190" },
  { label: "3 Farm", code: "11100" },
];

const ScfFacilitiesPanel = () => {
  const { data, isLoading, error } = useScfFacilities();

  if (isLoading) {
    return (
      <div className="space-y-4" aria-label="Loading SCF credit facilities">
        <Skeleton className="h-12 w-96" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
        Failed to load SCF facilities: {error.message}
      </div>
    );
  }

  const facilities = data?.facilities || [];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Supply-Chain Financing (SCF) Credit Facilities &amp; Escrow Waterfall
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Tranche release is gated by cycle state, DOC milestones, eFCR band, Cost-Based LTV (when enabled), side-selling checks, and zero unresolved critical alerts.
        </p>
      </div>

      {facilities.map((fac) => {
        const isAtRisk = fac.health === "red";
        const isSettled = fac.state === "settled";
        const hasCycleLink = typeof fac.cycle_id === "number" && fac.cycle_id > 0;
        const cycleLinkLabel = hasCycleLink ? "Inspect WIP Ledger in Odoo" : "Open Pond Cycles in Odoo";
        const cycleLinkTitle = hasCycleLink
          ? `Opens cycle ${fac.cycle_name} in Odoo (login required). Use the WIP Ledger button on the form to see 11510 lines.`
          : "Opens Pond Cycles list in Odoo (login required).";
        const sortedWaterfall = [...fac.waterfall_moves].sort((a, b) => a.date.localeCompare(b.date));

        return (
          <div
            key={fac.id}
            className={`rounded-xl border p-5 ${
              isAtRisk
                ? "border-red-300 bg-red-50/20"
                : isSettled
                ? "border-emerald-200 bg-emerald-50/20"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Landmark className="w-4 h-4 text-slate-600" />
                  <span className="font-bold text-base text-slate-900">
                    {fac.pond_code} · <span className="font-mono">{fac.name}</span>
                  </span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {fac.lender_name}
                  </Badge>
                  {fac.offtaker_name && (
                    <Badge variant="outline" className="font-mono text-xs border-sky-200 bg-sky-50 text-sky-700">
                      Offtaker: {fac.offtaker_name}
                    </Badge>
                  )}
                  {typeof fac.credit_score === "number" && (
                    <IllustrativeGradeBadge
                      grade={fac.credit_grade}
                      score={fac.credit_score}
                      pillars={fac.credit_score_pillars}
                      historyImputed={fac.history_imputed}
                    />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Cycle <span className="font-mono">{fac.cycle_name}</span> (DOC {fac.doc_days}) · Limit {formatIDR(fac.limit_amount)}
                  {fac.recommended_limit_idr ? ` (Auto-Rec ${formatIDR(fac.recommended_limit_idr)})` : ""} · Margin {fac.margin_rate_annual}% p.a. · Max eFCR {fac.target_efcr_max}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={odooCycleUrl(fac.cycle_id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={cycleLinkTitle}
                  aria-label={cycleLinkTitle}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-700 transition-colors"
                >
                  {cycleLinkLabel}
                  <ExternalLink className="w-3 h-3" />
                </a>
                <Badge
                  variant={isAtRisk ? "destructive" : "default"}
                  className={
                    isAtRisk
                      ? "text-xs"
                      : isSettled
                      ? "bg-emerald-600 text-xs"
                      : "bg-slate-800 text-xs"
                  }
                >
                  {fac.state.toUpperCase()} · {fac.health.toUpperCase()}
                </Badge>
              </div>
            </div>

            {/* Balance & Dynamic Borrowing Base (Cost-Based LTV) Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pb-4 border-b border-slate-200/80 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span>Total Disbursed</span>
                  <ProvenanceBadge source="ledger" />
                </div>
                <div className="font-bold text-sm text-slate-900 tabular-nums mt-0.5">{formatIDR(fac.total_disbursed)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span>Principal Outst. (21120)</span>
                  <ProvenanceBadge source="ledger" />
                </div>
                <div className="font-bold text-sm text-slate-900 tabular-nums mt-0.5">{formatIDR(fac.principal_outstanding)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span>Accrued Margin (21190)</span>
                  <ProvenanceBadge source="ledger" />
                </div>
                <div className="font-bold text-sm text-slate-900 tabular-nums mt-0.5">{formatIDR(fac.margin_outstanding)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span>WIP at Cost (11510)</span>
                  <ProvenanceBadge source="ledger" />
                </div>
                <div className="font-bold text-sm text-slate-900 tabular-nums mt-0.5">{formatIDR(fac.wip_valuation_idr)}</div>
              </div>
              <CostLtvCell
                pct={fac.biological_ltv_pct}
                status={fac.ltv_status}
                basis={fac.ltv_basis}
                maxPct={fac.max_ltv_pct}
                amberPct={fac.amber_ltv_pct}
              />
            </div>

            {/* Tranche Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
              {fac.tranches.map((tr) => {
                const trColor =
                  tr.state === "disbursed"
                    ? "border-emerald-200 bg-emerald-50/60"
                    : tr.state === "held"
                    ? "border-red-300 bg-red-50"
                    : tr.state === "eligible"
                    ? "border-sky-200 bg-sky-50/60"
                    : "border-slate-200 bg-slate-50";

                return (
                  <div key={tr.id} className={`rounded-lg border p-3 text-xs ${trColor}`}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-slate-900">{tr.name}</span>
                      <Badge
                        variant={tr.state === "held" ? "destructive" : "secondary"}
                        className={
                          tr.state === "disbursed"
                            ? "bg-emerald-600 text-white text-xs"
                            : tr.state === "eligible"
                            ? "bg-sky-600 text-white text-xs"
                            : "text-xs"
                        }
                      >
                        {tr.state.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="font-bold text-sm text-slate-800 tabular-nums">{formatIDR(tr.amount)}</div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Milestone: DOC {tr.milestone_doc}
                      {tr.disbursement_mode === "sapronak_input" ? " · Farm inputs 11410" : tr.disbursement_mode === "supplier_ap" ? " · Vendor AP" : " · Cash"}
                      {tr.input_qty ? ` (${tr.input_qty.toLocaleString("id-ID")} kg)` : ""}
                      {tr.disbursed_date ? ` · Disbursed ${tr.disbursed_date}` : ""}
                    </div>
                    {tr.state === "held" && tr.hold_reason && (
                      <div className="mt-2 pt-1.5 border-t border-red-200 flex items-start gap-1.5 text-xs text-red-700 font-semibold">
                        <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                        <span>{tr.hold_reason}</span>
                      </div>
                    )}
                    {tr.state === "disbursed" && tr.move_name && (
                      <div className="mt-1.5 font-mono text-xs text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {tr.move_name}
                      </div>
                    )}
                    {tr.state === "cancelled" && (
                      <div className="mt-1.5 text-xs text-slate-500 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Cancelled (early settlement)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Escrow Repayment Waterfall Proof */}
            {sortedWaterfall.length > 0 && (
              <div className="mt-4 pt-3 border-t border-emerald-200 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" aria-hidden="true" />
                  <span className="font-bold text-emerald-800 mr-1">Escrow Waterfall:</span>
                  {WATERFALL_STEPS.map((step, sIdx) => (
                    <span key={step.code} className="inline-flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/80 px-2 py-0.5 text-xs font-medium text-emerald-900">
                        <span>{step.label}</span>
                        <span className="font-mono text-emerald-700">{step.code}</span>
                      </span>
                      {sIdx < WATERFALL_STEPS.length - 1 && (
                        <span className="text-emerald-600 font-semibold" aria-hidden="true">→</span>
                      )}
                    </span>
                  ))}
                </div>
                {sortedWaterfall.map((wf, idx) => {
                  const isFinalSettlement = isSettled && idx === sortedWaterfall.length - 1;
                  return (
                    <div
                      key={`${wf.move_name}-${idx}`}
                      className="bg-white rounded-lg border border-emerald-200 p-3 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono">
                          <span>{wf.date}</span>
                          <span>·</span>
                          <span className="font-semibold text-slate-800">{wf.move_name}</span>
                          {wf.ref && <span className="text-slate-500">({wf.ref})</span>}
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            isFinalSettlement
                              ? "text-xs border-emerald-300 bg-emerald-50 text-emerald-800"
                              : "text-xs border-sky-300 bg-sky-50 text-sky-800"
                          }
                        >
                          {isFinalSettlement ? "FINAL SETTLEMENT" : "PARTIAL REPAYMENT"}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        <div>
                          <div className="text-slate-500">Escrow In (11120)</div>
                          <div className="font-bold text-slate-900 tabular-nums">{formatIDR(wf.escrow_total)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">0. Quality Claim (41190)</div>
                          <div className="font-bold text-amber-700 tabular-nums">{formatIDR(wf.claim_deducted || 0)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">1. Principal (21120)</div>
                          <div className="font-bold text-slate-900 tabular-nums">{formatIDR(wf.principal_repaid)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">2. Margin (21190)</div>
                          <div className="font-bold text-slate-900 tabular-nums">{formatIDR(wf.margin_repaid)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">3. Farm Residual (11100)</div>
                          <div className="font-bold text-emerald-700 tabular-nums">{formatIDR(wf.farm_residual)}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {facilities.length === 0 && (
        <div className="p-6 text-center text-sm text-slate-500 border border-dashed rounded-xl">
          <AlertTriangle className="w-5 h-5 mx-auto mb-1 text-slate-400" />
          No credit facilities configured in Odoo yet.
        </div>
      )}

      <TelemetryFootnote variant="panel" id="data-boundary" />
    </div>
  );
};

export default ScfFacilitiesPanel;
