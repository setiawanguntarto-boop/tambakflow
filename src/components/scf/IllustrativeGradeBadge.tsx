import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { CreditScorePillar } from "@/lib/odooClient";

const FALLBACK_PILLAR_LABELS = [
  "Technical Pond Capacity",
  "Historical Site eFCR",
  "Historical Site Survival",
  "Designated Offtaker Contract",
  "Cost-Based LTV Coverage",
  "Open Anomaly Alerts",
];

export interface IllustrativeGradeBadgeProps {
  grade?: "A" | "B" | "C" | "D";
  score: number;
  pillars?: CreditScorePillar[];
  historyImputed?: boolean;
}

const IllustrativeGradeBadge = ({
  grade,
  score,
  pillars,
  historyImputed,
}: IllustrativeGradeBadgeProps) => {
  const gradeLabel = grade ?? "—";
  const colorClass =
    grade === "A" || grade === "B"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80"
      : grade === "C"
      ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100/80"
      : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100/80";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`Illustrative grade ${gradeLabel}, score ${score} of 100. Not a credit rating.`}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1 ${colorClass}`}
        >
          <span>
            Illustrative Grade {gradeLabel} · {score}/100
          </span>
          <Info className="w-3 h-3 opacity-75" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs p-3 text-left text-xs space-y-2 leading-relaxed">
        <div className="font-semibold text-slate-900">Illustrative — not a credit rating</div>
        <p className="text-slate-600">
          Rule-based score from farm-reported operating data. Not issued by a licensed rating agency and not an offer or recommendation to lend.
        </p>
        {pillars && pillars.length > 0 ? (
          <table className="w-full border-collapse text-[11px]">
            <tbody>
              {pillars.map((p) => (
                <tr key={p.key} className="border-t border-slate-200/70">
                  <td className="py-1 pr-2 text-slate-700">{p.label}</td>
                  <td className="py-1 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {p.points}/{p.max}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ul className="list-disc pl-4 text-[11px] text-slate-700 space-y-0.5">
            {FALLBACK_PILLAR_LABELS.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        )}
        {historyImputed && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
            No closed-cycle history on this site yet: historical eFCR and survival use a neutral 14/20 default.
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  );
};

export default IllustrativeGradeBadge;
