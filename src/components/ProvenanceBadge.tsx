export type DataProvenance = "ledger" | "farm_reported" | "third_party";

const PROVENANCE_META: Record<DataProvenance, { label: string; className: string }> = {
  ledger: {
    label: "Ledger",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  farm_reported: {
    label: "Farm-reported",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
  third_party: {
    label: "Third-party matched",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
};

interface ProvenanceBadgeProps {
  source: DataProvenance;
}

export function ProvenanceBadge({ source }: ProvenanceBadgeProps) {
  const meta = PROVENANCE_META[source];
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-medium leading-none ${meta.className}`}
      data-provenance={source}
    >
      {meta.label}
    </span>
  );
}
