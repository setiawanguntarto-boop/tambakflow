import { AlertTriangle, CheckCircle2, Landmark, Lock, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatIDR, useScfFacilities } from "@/lib/odooClient";

const ScfFacilitiesPanel = () => {
  const { data, isLoading, error } = useScfFacilities();

  if (isLoading) {
    return <div className="py-10 text-center text-sm text-slate-500">Loading SCF credit facilities from Odoo...</div>;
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
          Tranche release is strictly gated by DOC milestones, eFCR target bands, and zero unresolved critical biological alerts.
        </p>
      </div>

      {facilities.map((fac) => {
        const isAtRisk = fac.health === "red";
        const isSettled = fac.state === "settled";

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
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-slate-600" />
                  <span className="font-bold text-base text-slate-900">
                    {fac.pond_code} · {fac.name}
                  </span>
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {fac.lender_name}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cycle {fac.cycle_name} (DOC {fac.doc_days}) · Limit {formatIDR(fac.limit_amount)} · Margin {fac.margin_rate_annual}% p.a. · Max eFCR {fac.target_efcr_max}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={isAtRisk ? "destructive" : "default"}
                  className={
                    isAtRisk
                      ? ""
                      : isSettled
                      ? "bg-emerald-600"
                      : "bg-slate-800"
                  }
                >
                  {fac.state.toUpperCase()} · {fac.health.toUpperCase()}
                </Badge>
              </div>
            </div>

            {/* Balance Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-slate-200/80 text-xs">
              <div>
                <div className="text-slate-500">Total Disbursed</div>
                <div className="font-bold text-sm text-slate-900">{formatIDR(fac.total_disbursed)}</div>
              </div>
              <div>
                <div className="text-slate-500">Principal Outst. (21120)</div>
                <div className="font-bold text-sm text-slate-900">{formatIDR(fac.principal_outstanding)}</div>
              </div>
              <div>
                <div className="text-slate-500">Accrued Margin (21190)</div>
                <div className="font-bold text-sm text-slate-900">{formatIDR(fac.margin_outstanding)}</div>
              </div>
              <div>
                <div className="text-slate-500">Total Liability</div>
                <div className="font-bold text-sm text-slate-900">{formatIDR(fac.total_outstanding)}</div>
              </div>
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
                            ? "bg-emerald-600 text-white text-[10px]"
                            : tr.state === "eligible"
                            ? "bg-sky-600 text-white text-[10px]"
                            : "text-[10px]"
                        }
                      >
                        {tr.state.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="font-mono font-bold text-slate-800">{formatIDR(tr.amount)}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Milestone: DOC {tr.milestone_doc}
                      {tr.disbursed_date ? ` · Disbursed ${tr.disbursed_date}` : ""}
                    </div>
                    {tr.state === "held" && tr.hold_reason && (
                      <div className="mt-2 pt-1.5 border-t border-red-200 flex items-start gap-1.5 text-[11px] text-red-700 font-semibold">
                        <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                        <span>{tr.hold_reason}</span>
                      </div>
                    )}
                    {tr.state === "disbursed" && tr.move_name && (
                      <div className="mt-1.5 font-mono text-[10px] text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {tr.move_name}
                      </div>
                    )}
                    {tr.state === "cancelled" && (
                      <div className="mt-1.5 text-[10px] text-slate-500 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Cancelled (early settlement)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Escrow Repayment Waterfall Proof */}
            {fac.waterfall_moves.length > 0 && (
              <div className="mt-4 pt-3 border-t border-emerald-200">
                <div className="text-xs font-bold text-emerald-800 mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Auto-Settled 3-Step Escrow Repayment Waterfall (11120 Escrow → 21120 / 21190 / 11100)
                </div>
                {fac.waterfall_moves.map((wf) => (
                  <div
                    key={wf.move_name}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white rounded-lg border border-emerald-200 p-3 text-xs"
                  >
                    <div>
                      <div className="text-slate-500">Escrow In (11120)</div>
                      <div className="font-mono font-bold text-slate-900">{formatIDR(wf.escrow_total)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">1. Principal (21120)</div>
                      <div className="font-mono font-bold text-slate-900">{formatIDR(wf.principal_repaid)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">2. Margin (21190)</div>
                      <div className="font-mono font-bold text-slate-900">{formatIDR(wf.margin_repaid)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">3. Farm Residual (11100)</div>
                      <div className="font-mono font-bold text-emerald-700">{formatIDR(wf.farm_residual)}</div>
                    </div>
                  </div>
                ))}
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
    </div>
  );
};

export default ScfFacilitiesPanel;
