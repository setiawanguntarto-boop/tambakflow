import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface CostLtvCellProps {
  pct?: number;
  status?: "green" | "amber" | "red";
  basis?: "measured" | "settled" | "no_wip";
  maxPct?: number;
  amberPct?: number;
  compact?: boolean;
}

const CostLtvCell = ({
  pct,
  status,
  basis,
  maxPct,
  amberPct,
  compact = false,
}: CostLtvCellProps) => {
  const amber = amberPct ?? 65;
  const max = maxPct ?? 75;

  let valueText: string;
  let valueClass: string;
  let badgeText: string;
  let badgeClass: string;

  if (basis === "settled") {
    valueText = "—";
    valueClass = "text-slate-500";
    badgeText = "SETTLED";
    badgeClass = "border-slate-300 bg-slate-100 text-slate-700";
  } else if (basis === "no_wip") {
    valueText = "n/a";
    valueClass = "text-red-600";
    badgeText = "NO WIP COLLATERAL";
    badgeClass = "border-red-300 bg-red-50 text-red-700";
  } else {
    valueText = `${(pct ?? 0).toFixed(1)}%`;
    valueClass =
      status === "red"
        ? "text-red-600"
        : status === "amber"
        ? "text-amber-600"
        : "text-emerald-700";
    badgeText = status === "red" ? "FREEZE" : status === "amber" ? "WATCH" : "OK";
    badgeClass =
      status === "red"
        ? "border-red-300 bg-red-50 text-red-700"
        : status === "amber"
        ? "border-amber-300 bg-amber-50 text-amber-700"
        : "border-emerald-300 bg-emerald-50 text-emerald-700";
  }

  return (
    <div>
      <div
        className={`flex items-center gap-1 ${
          compact ? "text-[10px] text-slate-500" : "text-slate-500"
        }`}
      >
        <span>Cost-Based LTV</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="What is Cost-Based LTV?"
              className="inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <Info className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs p-3 text-left text-xs space-y-1.5 leading-relaxed">
            <p className="font-semibold text-slate-900">
              Principal outstanding (21120) ÷ shrimp WIP carried at accumulated cost (11510).
            </p>
            <p className="text-slate-600">
              WIP is not marked to market before harvest. Fair value less costs to sell (PSAK 69) is recognized only at harvest.
            </p>
            <p className="text-slate-700 font-medium">
              WATCH at ≥ {amber}%, FREEZE above {max}% (new tranches blocked).
            </p>
          </TooltipContent>
        </Tooltip>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
        <span className={`font-mono font-bold ${compact ? "text-xs" : "text-sm"} ${valueClass}`}>
          {valueText}
        </span>
        <Badge
          variant="outline"
          className={`${compact ? "text-[9px] px-1 py-0" : "text-[10px] px-1.5 py-0"} ${badgeClass}`}
        >
          {badgeText}
        </Badge>
      </div>
    </div>
  );
};

export default CostLtvCell;
