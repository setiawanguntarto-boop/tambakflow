import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AquaPondSummary, formatIDR } from "@/lib/odooClient";

interface PondCardProps {
  pond: AquaPondSummary;
  onViewDetail: (pondCode: string) => void;
}

const PondCard = ({ pond, onViewDetail }: PondCardProps) => {
  const isCritical = pond.critical_alert_count > 0 || pond.facility_health === "red";
  const isPrep = pond.state === "prep";
  const isClosed = pond.state === "closed";

  const borderClass = isCritical
    ? "border-l-red-500 bg-red-50/20"
    : isPrep
    ? "border-l-sky-500"
    : isClosed
    ? "border-l-slate-400 bg-slate-50/40"
    : "border-l-emerald-500";

  return (
    <div
      className={`rounded-xl border border-slate-200 border-l-4 p-5 transition-all hover:shadow-md ${borderClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">{pond.code}</h3>
            <span className="text-xs text-slate-500">{pond.area_m2.toLocaleString("id-ID")} m²</span>
          </div>
          <p className="text-xs text-slate-500">
            {pond.cycle_name} · {isPrep ? `Prep Day ${pond.prep_day} / 19` : `DOC ${pond.doc_days}`}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge
            variant={isCritical ? "destructive" : "secondary"}
            className={
              isCritical
                ? ""
                : isPrep
                ? "bg-sky-100 text-sky-800"
                : isClosed
                ? "bg-slate-200 text-slate-700"
                : "bg-emerald-100 text-emerald-800"
            }
          >
            {pond.state_label}
          </Badge>
        </div>
      </div>

      {/* Key Biological & PSAK 69 Financial Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200/80">
        <div>
          <p className="text-[11px] text-slate-500 uppercase font-medium">WIP (11510)</p>
          <p className="font-bold text-sm text-slate-900 mt-0.5">{formatIDR(pond.wip_valuation_idr)}</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500 uppercase font-medium">All-in HPP/kg</p>
          <p className="font-bold text-sm text-slate-900 mt-0.5">
            {pond.hpp_per_kg > 0 ? formatIDR(pond.hpp_per_kg) : "—"}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500 uppercase font-medium">eFCR</p>
          <p
            className={`font-bold text-sm mt-0.5 ${
              pond.efcr > 1.6 ? "text-red-600" : pond.efcr > 0 ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            {pond.efcr > 0 ? pond.efcr.toFixed(2) : "—"}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500 uppercase font-medium">Biomass / SR</p>
          <p className="font-bold text-sm text-slate-900 mt-0.5">
            {pond.est_biomass_kg > 0
              ? `${pond.est_biomass_kg.toLocaleString("id-ID")} kg`
              : pond.harvested_kg_total > 0
              ? `${pond.harvested_kg_total.toLocaleString("id-ID")} kg harv.`
              : "Prep"}
          </p>
        </div>
      </div>

      {/* Alert & SCF Status Strip */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        {isCritical ? (
          <span className="inline-flex items-center gap-1.5 text-red-700 font-semibold">
            <AlertTriangle className="w-4 h-4" />
            {pond.critical_alert_count} Critical Alert · SCF Tranche Held
          </span>
        ) : isPrep ? (
          <span className="inline-flex items-center gap-1.5 text-sky-700 font-medium">
            <Clock className="w-4 h-4" />
            19-Day Preparation WIP Active
          </span>
        ) : isClosed ? (
          <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
            <Lock className="w-4 h-4" />
            Closed (WIP = Rp 0 · SCF Settled)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            No open critical alerts · SCF {pond.facility_state.toUpperCase()}
          </span>
        )}

        <Button
          size="sm"
          variant="ghost"
          onClick={() => onViewDetail(pond.code)}
          className="h-7 px-2.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:bg-emerald-50"
        >
          PSAK 69 Ledger
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Button>
      </div>
    </div>
  );
};

export default PondCard;
