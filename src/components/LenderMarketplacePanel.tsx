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
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import CostLtvCell from "@/components/scf/CostLtvCell";
import IllustrativeGradeBadge from "@/components/scf/IllustrativeGradeBadge";
import ListingCard from "@/components/scf/ListingCard";
import TelemetryFootnote from "@/components/scf/TelemetryFootnote";
import {
  formatIDR,
  odooCycleUrl,
  useAquaDashboard,
  useMarketplaceListings,
  useScfFacilities,
} from "@/lib/odooClient";

interface LenderMarketplacePanelProps {
  onInspectPond: (pondCode: string) => void;
}

const LenderMarketplacePanel = ({ onInspectPond }: LenderMarketplacePanelProps) => {
  const { data: dashboard } = useAquaDashboard();
  const { data: scfData, isLoading, error } = useScfFacilities();
  const { data: listingsData, isLoading: listingsLoading } = useMarketplaceListings();

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading lender desk">
        <Skeleton className="h-24 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-60 rounded-xl" />
          <Skeleton className="h-60 rounded-xl" />
        </div>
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
  const listings = listingsData?.listings || [];
  const marketplaceAvailable = listingsData?.marketplaceAvailable ?? true;

  return (
    <div className="space-y-6">
      {/* Read-Only Showcase Banner */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-sky-950 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-sm">
              Lender Discovery &amp; Surveillance Desk
            </span>
            <Badge variant="outline" className="border-sky-300 bg-white text-sky-800 text-xs font-mono">
              ILLUSTRATIVE · READ-ONLY SHOWCASE
            </Badge>
          </div>
          <p className="text-sky-900/90 leading-relaxed">
            Fed live from <code className="font-mono">/api/v1/aqua/dashboard</code>,{" "}
            <code className="font-mono">/api/v1/aqua/scf/facilities</code>, and{" "}
            <code className="font-mono">/api/v1/aqua/marketplace/listings</code>. Pledges are recorded exclusively inside the authenticated Odoo Lender Portal.
          </p>
          <TelemetryFootnote variant="compact" />
        </div>
      </div>

      {/* Open Financing Listings (Marketplace) */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">
          Open financing listings (invitation-only pilot)
        </h3>
        {listingsLoading ? (
          <Skeleton className="h-44 rounded-xl" />
        ) : !marketplaceAvailable ? (
          <p className="text-xs text-slate-500">
            Marketplace module not installed on this ledger.
          </p>
        ) : listings.length === 0 ? (
          <p className="text-xs text-slate-500">
            No open financing listings published right now.
          </p>
        ) : (
          <div className={listings.length === 1 ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 lg:grid-cols-2 gap-4"}>
            {listings.map((lst) => (
              <ListingCard key={lst.id} listing={lst} singleLayout={listings.length === 1} />
            ))}
          </div>
        )}
      </section>

      {/* Monitored Facilities */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Monitored facilities</h3>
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
            const hasCycleLink = typeof fac.cycle_id === "number" && fac.cycle_id > 0;
            const cycleLinkLabel = hasCycleLink ? "Inspect WIP Ledger in Odoo" : "Open Pond Cycles in Odoo";
            const cycleLinkTitle = hasCycleLink
              ? `Opens cycle ${fac.cycle_name} in Odoo (login required). Use the WIP Ledger button on the form to see 11510 lines.`
              : "Opens Pond Cycles list in Odoo (login required).";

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
                        <Badge variant="outline" className="text-xs font-mono">
                          {fac.cycle_name}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {pond ? `${pond.area_m2.toLocaleString("id-ID")} m² · ` : ""}
                        DOC {fac.doc_days} · Lead Lender <span className="font-mono">{fac.lender_name}</span>
                      </p>
                    </div>

                    {typeof fac.credit_score === "number" && (
                      <div className="flex-shrink-0">
                        <IllustrativeGradeBadge
                          grade={fac.credit_grade}
                          score={fac.credit_score}
                          pillars={fac.credit_score_pillars}
                          historyImputed={fac.history_imputed}
                        />
                      </div>
                    )}
                  </div>

                  {/* Funding Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                      <span className="text-slate-600 font-medium">
                        Disbursed: <strong className="text-slate-900">{formatIDR(fac.total_disbursed)}</strong>
                      </span>
                      <span className="text-slate-500">
                        Limit {formatIDR(fac.limit_amount)} ({fundedPct}%)
                      </span>
                    </div>
                    <div
                      className="w-full h-2 rounded-full bg-slate-100 overflow-hidden"
                      role="progressbar"
                      aria-valuenow={fundedPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${fac.pond_code} facility disbursement progress`}
                    >
                      <div
                        className={`h-full rounded-full transition-[width] duration-700 ease-out ${
                          isSettled ? "bg-emerald-600" : isRed ? "bg-red-500" : "bg-sky-600"
                        }`}
                        style={{ width: `${fundedPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50/90 border border-slate-200/70 p-3 text-xs">
                    <div>
                      <div className="text-xs text-slate-500">Principal (21120)</div>
                      <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        {formatIDR(fac.principal_outstanding)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">WIP at Cost (11510)</div>
                      <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        {formatIDR(fac.wip_valuation_idr)}
                      </div>
                    </div>
                    <CostLtvCell
                      compact
                      pct={fac.biological_ltv_pct}
                      status={fac.ltv_status}
                      basis={fac.ltv_basis}
                      maxPct={fac.max_ltv_pct}
                      amberPct={fac.amber_ltv_pct}
                    />
                  </div>

                  {/* Transparent Live Surveillance Signals */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label={`eFCR ${pond?.efcr ? pond.efcr.toFixed(2) : "not available"}, target max ${fac.target_efcr_max}. How is eFCR evaluated?`}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 tabular-nums"
                        >
                          <span>eFCR:</span>
                          <strong className="text-slate-900">{pond?.efcr ? pond.efcr.toFixed(2) : "—"}</strong>
                          <span className="text-slate-500">(max {fac.target_efcr_max})</span>
                          <Info className="w-3 h-3 text-slate-400" aria-hidden="true" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs p-3 text-left text-xs leading-relaxed">
                        Feed kg ÷ biomass gained (farm-reported). Tranche gate: 0.85 to the facility target. Evaluated from DOC 30 after one ABW sample.
                      </TooltipContent>
                    </Tooltip>

                    {fac.offtaker_name && (
                      <Badge variant="outline" className="bg-white font-normal text-xs text-sky-700 border-sky-200 font-mono">
                        <ShieldCheck className="w-3 h-3 mr-1" />
                        {fac.offtaker_name}
                      </Badge>
                    )}

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label="How are farm inputs disbursed?"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                        >
                          <span>Disbursed as farm inputs</span>
                          <Info className="w-3 h-3 text-slate-400" aria-hidden="true" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs p-3 text-left text-xs leading-relaxed">
                        Tranches pay input suppliers directly (posted to 11410 inventory); no cash to the farm.
                      </TooltipContent>
                    </Tooltip>

                    {(pond?.critical_alert_count || 0) > 0 ? (
                      <Badge variant="destructive" className="text-xs">
                        <ShieldAlert className="w-3 h-3 mr-1" />
                        {pond?.critical_alert_count} Critical Alert
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        0 Critical Alerts
                      </Badge>
                    )}
                    {heldCount > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {heldCount} Tranche Held
                      </Badge>
                    )}
                    {isSettled && (
                      <Badge className="bg-emerald-600 text-xs">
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
                    href={odooCycleUrl(fac.cycle_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={cycleLinkTitle}
                    aria-label={cycleLinkTitle}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    {cycleLinkLabel}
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
      </section>

      <TelemetryFootnote variant="panel" id="data-boundary" />
    </div>
  );
};

export default LenderMarketplacePanel;
