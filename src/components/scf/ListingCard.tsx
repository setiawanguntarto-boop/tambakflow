import { useState } from "react";
import { Building2, Check, Copy, ExternalLink, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import TelemetryFootnote from "@/components/scf/TelemetryFootnote";
import { formatIDR, ODOO_PORTAL_URL, type MarketplaceListing } from "@/lib/odooClient";

export interface ListingCardProps {
  listing: MarketplaceListing;
}

const ListingCard = ({ listing }: ListingCardProps) => {
  const [copied, setCopied] = useState(false);

  const isPublished = listing.state === "published";
  const isFunded = listing.state === "funded";
  const subtitle =
    listing.cycle_state === "prep"
      ? "Prep-stage facility syndication"
      : "Cycle facility syndication";

  const pledgedPct =
    listing.requested_amount > 0
      ? Math.min(Math.round((listing.pledged_amount / listing.requested_amount) * 100), 100)
      : 0;

  const lenderLabel = `${listing.lender_count} ${listing.lender_count === 1 ? "lender" : "lenders"}`;
  const portalUrl = `${ODOO_PORTAL_URL}${listing.portal_path}`;

  const handleCopyHash = async () => {
    if (!listing.terms_hash) return;
    try {
      await navigator.clipboard.writeText(listing.terms_hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable; full hash remains readable in tooltip
    }
  };

  return (
    <div
      className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
        isFunded
          ? "border-emerald-200 bg-emerald-50/25"
          : "border-sky-200 bg-white"
      }`}
    >
      <div className="space-y-3">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Building2 className="w-4 h-4 text-sky-600" aria-hidden="true" />
              <span className="font-bold text-slate-900">{listing.pond_code}</span>
              <Badge variant="outline" className="text-[10px] font-mono">
                {listing.name}
              </Badge>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {subtitle}
              {listing.cycle_state === "prep" && listing.prep_day > 0
                ? ` · Prep day ${listing.prep_day}`
                : listing.doc_days > 0
                ? ` · DOC ${listing.doc_days}`
                : ""}
            </p>
          </div>

          {isPublished ? (
            <Badge className="bg-sky-600 hover:bg-sky-600 text-[10px] font-mono tracking-wide">
              OPEN
            </Badge>
          ) : isFunded ? (
            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-[10px] font-mono tracking-wide">
              FULLY PLEDGED · AWAITING FARM CONFIRMATION
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] font-mono uppercase">
              {listing.state}
            </Badge>
          )}
        </div>

        {/* Syndication Progress Bar */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs mb-1.5">
            <span className="text-slate-700">
              Pledged: <strong className="text-slate-900 font-mono">{formatIDR(listing.pledged_amount)}</strong>{" "}
              of <span className="font-mono">{formatIDR(listing.requested_amount)}</span> ({pledgedPct}%)
            </span>
            <span className="font-mono text-slate-600">
              Remaining: <strong className="text-slate-900">{formatIDR(listing.remaining_amount)}</strong>
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isFunded ? "bg-emerald-600" : "bg-sky-600"
              }`}
              style={{ width: `${pledgedPct}%` }}
            />
          </div>
        </div>

        {/* Metadata Row: lender count, min ticket, terms hash */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-700">
          <Badge variant="outline" className="bg-slate-50 font-normal">
            {lenderLabel}
          </Badge>
          <Badge variant="outline" className="bg-slate-50 font-normal">
            Min ticket: <span className="ml-1 font-mono font-semibold">{formatIDR(listing.min_ticket)}</span>
          </Badge>
          {listing.funding_deadline && (
            <Badge variant="outline" className="bg-slate-50 font-normal">
              Deadline: <span className="ml-1 font-mono">{listing.funding_deadline}</span>
            </Badge>
          )}
          {listing.terms_hash_short && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  aria-label={`Copy full terms hash ${listing.terms_hash}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <span>terms {listing.terms_hash_short}</span>
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" aria-hidden="true" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-sm break-all font-mono text-[11px]">
                <div className="font-sans font-semibold mb-1">
                  {copied ? "Copied full SHA-256 terms hash" : "Frozen snapshot SHA-256 (click to copy)"}
                </div>
                {listing.terms_hash}
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Fixed no-disbursement disclosure */}
        <p className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
          No funds disbursed. A facility is created only after the farm confirms terms.
        </p>

        <div className="text-[11px]">
          <TelemetryFootnote variant="compact" />
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          {listing.cycle_name} · Schema v{listing.snapshot_schema_version}
        </span>

        {isPublished ? (
          <Button asChild size="sm" className="bg-sky-700 hover:bg-sky-800 text-xs h-8">
            <a href={portalUrl} target="_blank" rel="noopener noreferrer">
              Pledge in Lender Portal →
              <ExternalLink className="w-3.5 h-3.5 ml-1.5" aria-hidden="true" />
            </a>
          </Button>
        ) : (
          <Button size="sm" variant="secondary" disabled className="text-xs h-8">
            <Lock className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
            {isFunded ? "Fully pledged" : listing.state}
          </Button>
        )}
      </div>
    </div>
  );
};

export default ListingCard;
