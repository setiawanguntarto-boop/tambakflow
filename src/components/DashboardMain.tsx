import { useState } from "react";
import { AlertTriangle, ArrowLeft, Building2, Landmark, Layers, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PondCard from "./PondCard";
import PhChart from "./PhChart";
import LogbookTable from "./LogbookTable";
import ScfFacilitiesPanel from "./ScfFacilitiesPanel";
import LenderMarketplacePanel from "./LenderMarketplacePanel";
import { formatIDR, IS_API_KEY_CONFIGURED, useAquaDashboard, usePondLedger } from "@/lib/odooClient";

const DashboardMain = () => {
  const [selectedPondCode, setSelectedPondCode] = useState<string | null>(null);
  const { data: dashboard, isLoading, error, refetch, isFetching } = useAquaDashboard();
  const { data: ledger, isLoading: ledgerLoading } = usePondLedger(selectedPondCode);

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
      <div className="py-16 text-center text-sm text-slate-500">
        Connecting to Odoo 19 CE Open Ledger (`http://localhost:8079`)...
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

  // Pond Detail View (PSAK 69 WIP Ledger + Recharts Chart + Overhead & Harvest HPP)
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
          <div className="py-12 text-center text-sm text-slate-500">
            Loading live PSAK 69 journal lines for {selectedPondCode}...
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  {ledger.pond.code} — PSAK 69 Biological Asset Ledger
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ledger.pond.name} · {ledger.pond.area_m2.toLocaleString("id-ID")} m² · DOC {ledger.pond.doc_days}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-[11px] uppercase text-slate-500 font-semibold">WIP Valuation (11510)</div>
                <div className="text-lg font-extrabold text-emerald-700 mt-1">
                  {formatIDR(ledger.pond.wip_valuation_idr)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-[11px] uppercase text-slate-500 font-semibold">All-in HPP / kg</div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {ledger.pond.hpp_per_kg > 0 ? formatIDR(ledger.pond.hpp_per_kg) : "—"}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-[11px] uppercase text-slate-500 font-semibold">eFCR / ABW</div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {ledger.pond.efcr > 0 ? ledger.pond.efcr.toFixed(2) : "—"} · {ledger.pond.est_abw_gr}g
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-[11px] uppercase text-slate-500 font-semibold">Projected Harvest Value</div>
                <div className="text-lg font-extrabold text-blue-700 mt-1">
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
            {dashboard.site_name} ({dashboard.site_code})
          </h2>
          <p className="text-xs text-slate-500">
            Live biological WIP, All-in HPP/kg, anomaly guards &amp; SCF credit governance from Odoo 19 CE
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
          <div className="text-[11px] uppercase font-semibold text-slate-500">Total Biological WIP (11510)</div>
          <div className="text-lg font-extrabold text-emerald-700 mt-1">{formatIDR(kpis.total_wip_idr)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.active_ponds} active / {kpis.total_ponds} ponds
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-500">Avg All-in HPP / kg</div>
          <div className="text-lg font-extrabold text-slate-900 mt-1">{formatIDR(kpis.avg_hpp_per_kg)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Feed + PL + Area×DPP Overhead</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-500">Active Anomaly Alerts</div>
          <div
            className={`text-lg font-extrabold mt-1 flex items-center gap-1.5 ${
              kpis.critical_alerts_count > 0 ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {kpis.critical_alerts_count > 0 && <AlertTriangle className="w-4 h-4" />}
            {kpis.active_alerts_count}
            {kpis.critical_alerts_count > 0 && (
              <span className="text-xs font-semibold">({kpis.critical_alerts_count} critical)</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">48h Feed-Drop &amp; eFCR Guards</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-500">SCF Disbursed / Held</div>
          <div className="text-lg font-extrabold text-slate-900 mt-1">{formatIDR(kpis.scf_disbursed_idr)}</div>
          <div className="text-[11px] text-red-600 font-semibold mt-0.5">
            {kpis.scf_held_idr > 0 ? `Held: ${formatIDR(kpis.scf_held_idr)}` : "All tranches healthy"}
          </div>
        </div>
      </div>

      {/* Tabs: Pond Control Tower vs SCF Tranches vs Lender Marketplace (Concept) */}
      <Tabs defaultValue="ponds" className="w-full">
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
            <PondCard key={pond.id} pond={pond} onViewDetail={(code) => setSelectedPondCode(code)} />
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
