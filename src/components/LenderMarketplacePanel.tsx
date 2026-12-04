import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Info,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatIDR,
  ODOO_WEB_URL,
  useAquaDashboard,
  useScfFacilities,
} from "@/lib/odooClient";

interface LenderMarketplacePanelProps {
  onInspectPond: (pondCode: string) => void;
}

const LenderMarketplacePanel = ({ onInspectPond }: LenderMarketplacePanelProps) => {
  const { data: dashboard } = useAquaDashboard();
  const { data: scfData, isLoading, error } = useScfFacilities();

  if (isLoading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading Lender Discovery &amp; Surveillance Desk from Odoo 19 CE...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
        Failed to load marketplace preview: {error.message}
      </div>
    );
  }

  const facilities = scfData?.facilities || [];
  const pondsByCode = new Map((dashboard?.ponds || []).map((p) => [p.code, p]));

  return (
    <div className="space-y-5">
      {/* Phase 0 Concept Banner */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-sky-950 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-sm">
              Lender Discovery &amp; Surveillance Desk
            </span>
            <Badge variant="outline" className="border-sky-300 bg-white text-sky-800 text-[10px] font-mono">
              CONCEPT · READ-ONLY SHOWCASE
            </Badge>
          </div>
          <p className="text-sky-900/90 leading-relaxed">
            Fed live from <code>/api/v1/aqua/dashboard</code> and <code>/api/v1/aqua/scf/facilities</code> (no separate marketplace ledger yet).
            All grades are <strong>illustrative</strong> signals derived from open critical alerts, eFCR band, held tranches, and offtaker linkage.
            WIP (<code>11510</code>) is measured <strong>at cost</strong>; PSAK 69 FVLCTS is recognized only at harvest.
            Field logs are farmer-reported pending Phase 3 supplier &amp; weighbridge verification.
          </p>
        </div>
      </div>

      {/* Deal Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {facilities.map((fac) => {
          const pond = pondsByCode.get(fac.pond_code);
          const heldCount = fac.tranches.filter((t) => t.state === "held").length;
          const fundedPct =
            fac.limit_amount > 0
              ? Math.min(Math.round((fac.total_disbursed / fac.limit_amount) * 100), 100)
              : 0;
          const isRed = fac.health === "red";
          const isSettled = fac.state === "settled";

          return (
            <div
              key={fac.id}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                isRed
                  ? "border-red-200 bg-red-50/15"
                  : isSettled
                  ? "border-emerald-200 bg-emerald-50/20"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-slate-500" />
                      <span className="font-bold text-slate-900">
                        {dashboard?.site_code || "SITE-NORTH-01"} · {fac.pond_code}
                      </span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {fac.cycle_name}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {pond ? `${pond.area_m2.toLocaleString("id-ID")} m² · ` : ""}
                      DOC {fac.doc_days} · Lead Lender {fac.lender_name}
                    </p>
                  </div>

                  {typeof fac.credit_score === "number" && (
                    <Badge
                      variant="outline"
                      className={`font-mono text-[11px] flex-shrink-0 ${
                        fac.credit_grade === "A" || fac.credit_grade === "B"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : fac.credit_grade === "C"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                    >
                      Illustrative {fac.credit_grade} ({fac.credit_score}/100)
                    </Badge>
                  )}
                </div>

                {/* Funding Bar */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-600 font-medium">
                      Disbursed: <strong className="text-slate-900">{formatIDR(fac.total_disbursed)}</strong>
                    </span>
                    <span className="text-slate-500 font-mono">
                      Limit {formatIDR(fac.limit_amount)} ({fundedPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isSettled ? "bg-emerald-600" : isRed ? "bg-red-500" : "bg-sky-600"
                      }`}
                      style={{ width: `${fundedPct}%` }}
                    />
                  </div>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50/90 border border-slate-200/70 p-3 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">Principal (21120)</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {formatIDR(fac.principal_outstanding)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">WIP at Cost (11510)</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {formatIDR(fac.wip_valuation_idr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Cost-Based LTV</div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span
                        className={`font-mono font-bold ${
                          fac.ltv_status === "red"
                            ? "text-red-600"
                            : fac.ltv_status === "amber"
                            ? "text-amber-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {(fac.biological_ltv_pct ?? 0).toFixed(1)}%
                      </span>
                      <span className="text-[9px] uppercase font-bold text-slate-500">
                        {fac.ltv_status === "red" ? "FREEZE" : fac.ltv_status === "amber" ? "WATCH" : "OK"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Transparent Live Surveillance Signals */}
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <Badge variant="outline" className="bg-white font-normal text-slate-700">
                    eFCR: <strong className="ml-1 font-mono">{pond?.efcr ? pond.efcr.toFixed(2) : "—"}</strong>
                    <span className="text-slate-400 ml-1">(max {fac.target_efcr_max})</span>
                  </Badge>
                  {fac.offtaker_name && (
                    <Badge variant="outline" className="bg-white font-normal text-sky-700 border-sky-200">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      {fac.offtaker_name}
                    </Badge>
                  )}
                  <Badge variant="outline" className="bg-white font-normal text-slate-700">
                    Mode: Sapronak 11410
                  </Badge>
                  {(pond?.critical_alert_count || 0) > 0 ? (
                    <Badge variant="destructive" className="text-[10px]">
                      <ShieldAlert className="w-3 h-3 mr-1" />
                      {pond?.critical_alert_count} Critical Alert
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      0 Critical Alerts
                    </Badge>
                  )}
                  {heldCount > 0 && (
                    <Badge variant="destructive" className="text-[10px]">
                      {heldCount} Tranche Held
                    </Badge>
                  )}
                  {isSettled && (
                    <Badge className="bg-emerald-600 text-[10px]">
                      Escrow Settled (100%)
                    </Badge>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-8"
                  onClick={() => onInspectPond(fac.pond_code)}
                >
                  <FileSearch className="w-3.5 h-3.5 mr-1.5" />
                  Inspect Live WIP Ledger
                </Button>
                <a
                  href={`${ODOO_WEB_URL}/odoo/action-aqua_core_ledger.aqua_pond_cycle_action`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Open in Odoo 19 CE
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {facilities.length === 0 && (
        <div className="p-6 text-center text-sm text-slate-500 border border-dashed rounded-xl">
          <AlertTriangle className="w-5 h-5 mx-auto mb-1 text-slate-400" />
          No active facilities available for lender discovery.
        </div>
      )}
    </div>
  );
};

export default LenderMarketplacePanel;
