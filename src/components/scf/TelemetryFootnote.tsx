import { Info } from "lucide-react";

export interface TelemetryFootnoteProps {
  variant?: "panel" | "compact";
  id?: string;
}

const TelemetryFootnote = ({ variant = "panel", id }: TelemetryFootnoteProps) => {
  if (variant === "compact") {
    return (
      <p className="text-sky-900/90 leading-relaxed text-xs">
        <strong>Data boundary:</strong> farm-reported telemetry (not third-party checked), WIP at accumulated cost, and illustrative grades.{" "}
        <a href="#data-boundary" className="underline font-semibold hover:text-sky-700">
          Read full disclosure
        </a>
        .
      </p>
    );
  }

  return (
    <div
      id={id}
      className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-600 flex items-start gap-2.5 leading-relaxed"
    >
      <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
      <p>
        <strong className="text-slate-700">Data boundary.</strong> Feed, mortality, sampling and harvest weights on this ledger are self-reported by farm staff through WhatsApp or Odoo. They are not yet cross-checked against third-party physical evidence (supplier delivery receipts, buyer weighbridge tickets). WIP (11510) is carried at accumulated cost; PSAK 69 fair value less costs to sell is recognized only at harvest. Grades are illustrative and are not credit ratings.
      </p>
    </div>
  );
};

export default TelemetryFootnote;
