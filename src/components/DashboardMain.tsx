import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Building2, Info, Landmark, Layers, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import PondCard from "./PondCard";
import PhChart from "./PhChart";
import LogbookTable from "./LogbookTable";
import ScfFacilitiesPanel from "./ScfFacilitiesPanel";
import LenderMarketplacePanel from "./LenderMarketplacePanel";
import type { WaCommandEvent } from "./WhatsAppMockup";
import {
  formatIDR,
  IS_API_KEY_CONFIGURED,
  useAquaDashboard,
  useMarketplaceListings,
  usePondLedger,
  useScfFacilities,
} from "@/lib/odooClient";

interface DashboardMainProps {
  lastEvent?: WaCommandEvent | null;
}

const DashboardMain = ({ lastEvent }: DashboardMainProps) => {
  const [selectedPondCode, setSelectedPondCode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("ponds");
  const [highlightState, setHighlightState] = useState<{ pond: string; kind: "ok" | "alert" } | null>(null);
  const pondCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const { data: dashboard, isLoading, error, refetch, isFetching } = useAquaDashboard();
  const { data: ledger, isLoading: ledgerLoading } = usePondLedger(selectedPondCode);
  // Prefetch SCF facilities and marketplace listings with the dashboard so tabs switch immediately
  const { data: scfData } = useScfFacilities();
  useMarketplaceListings();

  const targetEfcrByPond = useMemo(() => {
    const map = new Map<string, number>();
    for (const fac of scfData?.facilities || []) {
      if (fac.pond_code && fac.target_efcr_max > 0) {
        map.set(fac.pond_code, fac.target_efcr_max);
      }
    }
    return map;
  }, [scfData]);

  useEffect(() => {
    if (!lastEvent) return;

    if (lastEvent.kind === "rejected") {
      toast.error(lastEvent.message || "Command rejected by guard.");
      return;
    }

    const pondCode = lastEvent.pond;
    if (pondCode) {
      setHighlightState({ pond: pondCode, kind: lastEvent.kind });
    }

    const title = lastEvent.logName
      ? `${pondCode} · ${lastEvent.logName} validated`
      : lastEvent.harvestName
      ? `${pondCode} · Draft harvest ${lastEvent.harvestName}`
      : `${pondCode} updated`;
    const description =
      typeof lastEvent.wipAmount === "number" && lastEvent.wipAmount > 0
        ? `WIP +${formatIDR(lastEvent.wipAmount)}`
        : lastEvent.message;

    const action = pondCode
      ? {
          label: "Show pond",
          onClick: () => {
            setSelectedPondCode(null);
            setActiveTab("ponds");
            window.setTimeout(() => {
              pondCardRefs.current[pondCode]?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              });
            }, 60);
          },
        }
      : undefined;

    if (lastEvent.kind === "alert") {
      toast.warning(title, { description, action });
    } else {
      toast.success(title, { description, action });
    }

    const timer = window.setTimeout(() => {
      setHighlightState((prev) => (prev && prev.pond === pondCode ? null : prev));
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [lastEvent]);

  if (!IS_API_KEY_CONFIGURED) {
    return (
      <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-2">
        <div className="font-bold">API Key Setup Required</div>
        <p>
          Create <code>.env.local</code> in the <code>tambakflow</code> root with{" "}
          <code>VITE_AQUA_API_KEY=&lt;your-odoo-key&gt;</code> (matching Odoo system parameter{" "}
          <code>aqua_wa_scf_bridge.api_key</code>) and restart Vite.
        </p>
        <p className="text-xs text-amber-800">
          Note: <code>VITE_*</code> values are public in the browser bundle. For any non-localhost deployment,
          move the key behind a server-side proxy.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading dashboard">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-6 w-72" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex justify-between">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-5 w-24" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((j) => (
                  <Skeleton key={j} className="h-10 w-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 space-y-2">
        <div className="font-bold">Cannot reach Odoo 19 CE API</div>
        <div>{error instanceof Error ? error.message : "Unexpected error loading dashboard."}</div>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  // Pond Detail View (WIP Ledger + Recharts Chart + Overhead & Harvest HPP)
  if (selectedPondCode) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedPondCode(null)}
            className="text-slate-700 hover:text-emerald-700"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to Control Tower
          </Button>
          <span className="text-xs font-mono text-slate-500">
            {ledger?.pond.cycle_name || selectedPondCode}
          </span>
        </div>

        {ledgerLoading || !ledger ? (
          <div className="space-y-4" aria-label="Loading pond ledger">
            <Skeleton className="h-8 w-80" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  {ledger.pond.code} · Biological Asset WIP Ledger
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {ledger.pond.name} · {ledger.pond.area_m2.toLocaleString("id-ID")} m² · DOC {ledger.pond.doc_days}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-xs uppercase text-slate-500 font-semibold">WIP Valuation (11510)</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                  {formatIDR(ledger.pond.wip_valuation_idr)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-xs uppercase text-slate-500 font-semibold">All-in HPP / kg</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {ledger.pond.hpp_per_kg > 0 ? formatIDR(ledger.pond.hpp_per_kg) : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-xs uppercase text-slate-500 font-semibold">eFCR / ABW</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {ledger.pond.efcr > 0 ? ledger.pond.efcr.toFixed(2) : "—"} · {ledger.pond.est_abw_gr}g
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-xs uppercase text-slate-500 font-semibold">Projected Harvest Value</div>
                <div className="text-2xl font-extrabold text-blue-700 mt-1 tabular-nums">
                  {formatIDR(ledger.pond.projected_harvest_value_idr)}
                </div>
              </div>
            </div>

            <PhChart timeline={ledger.wip_timeline} pondCode={ledger.pond.code} />

            <LogbookTable
              journalLines={ledger.journal_lines}
              overheadLines={ledger.overhead_lines}
              harvests={ledger.harvests}
            />
          </>
        )}
      </div>
    );
  }

  const { kpis, ponds } = dashboard;

  return (
    <div className="space-y-6">
      {/* Header + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {dashboard.site_name} (<span className="font-mono">{dashboard.site_code}</span>)
          </h2>
          <p className="text-xs text-slate-500">
            Live biological WIP at cost, All-in HPP/kg, anomaly guards &amp; SCF credit governance from Odoo 19 CE
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? "animate-spin" : ""}`} />
          Sync Odoo
        </Button>
      </div>

      {/* Top KPI Bar */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-1 text-xs uppercase font-semibold text-slate-500">
            <span>Total Biological WIP (11510)</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="What is WIP (11510)?"
                  className="inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs p-3 text-left text-xs leading-relaxed">
                Accumulated cost of the live crop: PL, feed, materials and absorbed overhead. Not a market value.
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {formatIDR(kpis.total_wip_idr)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {kpis.active_ponds} active / {kpis.total_ponds} ponds
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-xs uppercase font-semibold text-slate-500">Avg All-in HPP / kg</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatIDR(kpis.avg_hpp_per_kg)}
          </div>
          <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
            <span>Carrying WIP ÷ book biomass</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="How is Avg All-in HPP per kg computed?"
                  className="inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs p-3 text-left text-xs leading-relaxed">
                All-in cost per kg: feed, PL, materials and Area × DPP overhead absorbed into WIP (11510), divided by estimated book biomass.
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-xs uppercase font-semibold text-slate-500">Active Anomaly Alerts</div>
          <div
            className={`text-2xl font-extrabold mt-1 flex items-center gap-1.5 tabular-nums ${
              kpis.critical_alerts_count > 0 ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {kpis.critical_alerts_count > 0 && <AlertTriangle className="w-5 h-5" />}
            {kpis.active_alerts_count}
            {kpis.critical_alerts_count > 0 && (
              <span className="text-xs font-semibold">({kpis.critical_alerts_count} critical)</span>
            )}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">48h Feed-Drop &amp; eFCR Guards</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-xs uppercase font-semibold text-slate-500">SCF Outstanding</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatIDR(kpis.scf_principal_outstanding_idr)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Lifetime disbursed {formatIDR(kpis.scf_disbursed_idr)}
            {kpis.scf_held_idr > 0 && (
              <span className="text-red-600 font-semibold"> · Held {formatIDR(kpis.scf_held_idr)}</span>
            )}
          </div>
        </div>
      </div>

      {/* Controlled Tabs: Pond Control Tower vs SCF Tranches vs Lender Desk */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-2xl">
          <TabsTrigger value="ponds" className="gap-1.5">
            <Layers className="w-4 h-4" />
            Pond Control Tower ({ponds.length})
          </TabsTrigger>
          <TabsTrigger value="scf" className="gap-1.5">
            <Landmark className="w-4 h-4" />
            SCF Tranches &amp; Waterfall
          </TabsTrigger>
          <TabsTrigger value="marketplace" className="gap-1.5">
            <Building2 className="w-4 h-4" />
            Lender Desk (Illustrative)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ponds" className="mt-4 space-y-4">
          {ponds.map((pond) => (
            <div
              key={pond.id}
              ref={(el) => {
                pondCardRefs.current[pond.code] = el;
              }}
            >
              <PondCard
                pond={pond}
                targetEfcrMax={targetEfcrByPond.get(pond.code)}
                highlight={highlightState?.pond === pond.code ? highlightState.kind : undefined}
                onViewDetail={(code) => setSelectedPondCode(code)}
              />
            </div>
          ))}
        </TabsContent>

        <TabsContent value="scf" className="mt-4">
          <ScfFacilitiesPanel />
        </TabsContent>

        <TabsContent value="marketplace" className="mt-4">
          <LenderMarketplacePanel onInspectPond={(code) => setSelectedPondCode(code)} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DashboardMain;
