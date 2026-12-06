import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Info, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AquaPondSummary, formatIDR } from "@/lib/odooClient";
import { ProvenanceBadge } from "./ProvenanceBadge";

interface PondCardProps {
  pond: AquaPondSummary;
  targetEfcrMax?: number;
  highlight?: "ok" | "alert";
  onViewDetail: (pondCode: string) => void;
}

function lifecycleBadgeClass(state: AquaPondSummary["state"]): string {
  switch (state) {
    case "prep":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "stocked":
    case "growing":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "partial_harvest":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "closed":
    case "cancelled":
    default:
      return "bg-slate-200 text-slate-700 border-slate-300";
  }
}

function efcrColorClass(efcr: number, targetEfcrMax?: number): string {
  if (!efcr || efcr <= 0 || !targetEfcrMax || targetEfcrMax <= 0) {
    return "text-slate-400";
  }
  if (efcr > targetEfcrMax) {
    return "text-red-600";
  }
  if (efcr >= targetEfcrMax - 0.05) {
    return "text-amber-600";
  }
  return "text-emerald-700";
}

const PondCard = ({ pond, targetEfcrMax, highlight, onViewDetail }: PondCardProps) => {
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

  const ringClass =
    highlight === "alert"
      ? "ring-2 ring-red-400 ring-offset-2"
      : highlight === "ok"
      ? "ring-2 ring-emerald-400 ring-offset-2"
      : "";

  return (
    <div
      className={`rounded-xl border border-slate-200 border-l-4 p-5 transition-shadow duration-500 hover:shadow-md ${borderClass} ${ringClass}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">{pond.code}</h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {pond.area_m2.toLocaleString("id-ID")} m²
            </span>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            <span className="font-mono">{pond.cycle_name}</span> ·{" "}
            {isPrep ? `Prep Day ${pond.prep_day} / 19` : `DOC ${pond.doc_days}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {highlight && (
            <Badge
              variant="outline"
              className={`text-xs motion-reduce:animate-none ${
                highlight === "alert"
                  ? "bg-red-50 text-red-700 border-red-300"
                  : "bg-emerald-50 text-emerald-700 border-emerald-300"
              }`}
            >
              Updated just now
            </Badge>
          )}
          <Badge variant="outline" className={`text-xs ${lifecycleBadgeClass(pond.state)}`}>
            {pond.state_label}
          </Badge>
        </div>
      </div>

      {/* Key Biological & Financial Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200/80">
        <div>
          <div className="flex items-center gap-1 text-xs text-slate-500 uppercase font-medium">
            <span>WIP (11510)</span>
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
          <p className="font-bold text-base text-slate-900 mt-0.5 tabular-nums">
            {formatIDR(pond.wip_valuation_idr)}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-xs text-slate-500 uppercase font-medium">All-in HPP/kg</p>
            <ProvenanceBadge source="ledger" />
          </div>
          <p className="font-bold text-base text-slate-900 mt-0.5 tabular-nums">
            {pond.hpp_per_kg > 0 ? formatIDR(pond.hpp_per_kg) : "—"}
          </p>
          <p className="text-xs text-slate-500">WIP ÷ book biomass</p>
        </div>

        <div>
          <div className="flex items-center gap-1 text-xs text-slate-500 uppercase font-medium">
            <span>eFCR</span>
            <ProvenanceBadge source="farm_reported" />
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="How is eFCR evaluated?"
                  className="inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs p-3 text-left text-xs leading-relaxed">
                Feed kg ÷ biomass gained (farm-reported). Tranche gate: 0.85 to the facility target. Evaluated from DOC 30 after one ABW sample.
              </TooltipContent>
            </Tooltip>
          </div>
          <p className={`font-bold text-base mt-0.5 tabular-nums ${efcrColorClass(pond.efcr, targetEfcrMax)}`}>
            {pond.efcr > 0 ? pond.efcr.toFixed(2) : "—"}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500 uppercase font-medium">Biomass · SR</p>
          <p className={`font-bold text-base mt-0.5 tabular-nums ${isPrep ? "text-slate-400" : "text-slate-900"}`}>
            {isPrep
              ? "—"
              : isClosed
              ? `${pond.harvested_kg_total.toLocaleString("id-ID")} kg harvested`
              : `${pond.est_biomass_kg.toLocaleString("id-ID")} kg · ${Math.round(pond.est_survival_pct)}%`}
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
          WIP Ledger
          <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Button>
      </div>
    </div>
  );
};

export default PondCard;
