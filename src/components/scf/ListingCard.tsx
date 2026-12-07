import { useState } from "react";
import { Building2, Check, Copy, ExternalLink, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatIDR, ODOO_PORTAL_URL, type MarketplaceListing } from "@/lib/odooClient";

export interface ListingCardProps {
  listing: MarketplaceListing;
  singleLayout?: boolean;
}

const LISTING_STATE_LABELS: Record<string, string> = {
  published: "OPEN",
  funded: "FULLY PLEDGED",
  expired: "EXPIRED",
  active: "FACILITY ACTIVE",
  closed: "CLOSED",
  cancelled: "CANCELLED",
  defaulted: "DEFAULTED",
};

function formatDeadlineInfo(isoDate: string | null): { text: string; passed: boolean } | null {
  if (!isoDate) return null;
  const parts = isoDate.split("-").map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return { text: isoDate, passed: false };
  }
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((target.getTime() - todayLocal.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = target.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  if (diffDays <= 0) {
    return { text: `${formatted} · Deadline passed`, passed: true };
  }
  const dayWord = diffDays === 1 ? "day" : "days";
  return { text: `${formatted} · ${diffDays} ${dayWord} left`, passed: false };
}

const ListingCard = ({ listing, singleLayout = false }: ListingCardProps) => {
  const [copied, setCopied] = useState(false);

  const isPublished = listing.state === "published";
  const isFunded = listing.state === "funded";
  const stateLabel = LISTING_STATE_LABELS[listing.state] || listing.state.toUpperCase();
  const subtitle =
    listing.cycle_state === "prep"
      ? "Prep-stage financing listing"
      : "Cycle financing listing";

  const pledgedPct =
    listing.requested_amount > 0
      ? Math.min(Math.round((listing.pledged_amount / listing.requested_amount) * 100), 100)
      : 0;

  const lenderLabel = `${listing.lender_count} ${listing.lender_count === 1 ? "lender" : "lenders"}`;
  const portalUrl = `${ODOO_PORTAL_URL}${listing.portal_path}`;
  const deadlineInfo = formatDeadlineInfo(listing.funding_deadline);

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
        singleLayout ? "lg:flex-row lg:items-stretch lg:gap-6" : ""
      } ${
        isFunded
          ? "border-emerald-200 bg-emerald-50/25"
          : "border-sky-200 bg-white"
      }`}
    >
      <div className="space-y-3 flex-1 min-w-0">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Building2 className="w-4 h-4 text-sky-600" aria-hidden="true" />
              <span className="font-bold text-slate-900">{listing.pond_code}</span>
              <Badge variant="outline" className="text-xs font-mono">
                {listing.name}
              </Badge>
              {typeof listing.is_affiliated_originator === "boolean" && (
                <Badge
                  variant="outline"
                  className={
                    listing.is_affiliated_originator
                      ? "text-xs border-amber-300 bg-amber-50 text-amber-900 font-medium"
                      : "text-xs border-slate-200 bg-slate-50 text-slate-700 font-medium"
                  }
                >
                  {listing.is_affiliated_originator ? "Afiliasi Originator" : "Mitra Independen"}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              {listing.spoke_name ? `${listing.spoke_name} · ` : ""}
              {subtitle}
              {listing.cycle_state === "prep" && listing.prep_day > 0
                ? ` · Prep day ${listing.prep_day}`
                : listing.doc_days > 0
                ? ` · DOC ${listing.doc_days}`
                : ""}
            </p>
          </div>

          {isPublished ? (
            <Badge className="bg-sky-600 hover:bg-sky-600 text-xs font-semibold tracking-wide">
              {stateLabel}
            </Badge>
          ) : isFunded ? (
            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-xs font-semibold tracking-wide">
              {stateLabel}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs font-semibold tracking-wide">
              {stateLabel}
            </Badge>
          )}
        </div>

        {/* Pledge Progress Bar */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs mb-1.5 tabular-nums">
            <span className="text-slate-700">
              Pledged: <strong className="text-slate-900">{formatIDR(listing.pledged_amount)}</strong>{" "}
              of <span>{formatIDR(listing.requested_amount)}</span> ({pledgedPct}%)
            </span>
            <span className="text-slate-600">
              Remaining: <strong className="text-slate-900">{formatIDR(listing.remaining_amount)}</strong>
            </span>
          </div>
          <div
            className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={pledgedPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${listing.pond_code} pledge progress`}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-700 ease-out ${
                isFunded ? "bg-emerald-600" : "bg-sky-600"
              }`}
              style={{ width: `${pledgedPct}%` }}
            />
          </div>
          {isFunded && (
            <p className="text-xs font-medium text-emerald-800 mt-1.5">
              Awaiting farm confirmation · no funds disbursed
            </p>
          )}
        </div>

        {/* Metadata Row: lender count, min ticket, deadline, terms hash, data boundary link */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
          <Badge variant="outline" className="bg-slate-50 font-normal text-xs tabular-nums">
            {lenderLabel}
          </Badge>
          <Badge variant="outline" className="bg-slate-50 font-normal text-xs tabular-nums">
            Min ticket: <span className="ml-1 font-semibold">{formatIDR(listing.min_ticket)}</span>
          </Badge>
          {deadlineInfo && (
            <Badge
              variant="outline"
              className={`font-normal text-xs tabular-nums ${
                deadlineInfo.passed
                  ? "bg-amber-50 border-amber-300 text-amber-800"
                  : "bg-slate-50 text-slate-700"
              }`}
            >
              Deadline: <span className="ml-1">{deadlineInfo.text}</span>
            </Badge>
          )}
          {listing.terms_hash_short && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  aria-label={`Copy full terms hash ${listing.terms_hash}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <span>SHA-256 terms {listing.terms_hash_short}…</span>
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-sm break-all font-mono text-xs">
                <div className="font-sans font-semibold mb-1">
                  {copied ? "Copied full SHA-256 terms hash" : "Frozen snapshot SHA-256 (click to copy)"}
                </div>
                {listing.terms_hash}
              </TooltipContent>
            </Tooltip>
          )}
          <span className="sr-only" aria-live="polite">
            {copied ? "Copied full SHA-256 terms hash to clipboard." : ""}
          </span>
          <a
            href="#data-boundary"
            className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-600 hover:border-sky-300 hover:text-sky-700 transition-colors"
          >
            Farm-reported data
          </a>
        </div>
      </div>

      {/* Action Footer / Right Column on singleLayout */}
      <div
        className={`flex flex-col justify-between gap-3 pt-3 border-t border-slate-200/80 ${
          singleLayout ? "lg:w-72 lg:flex-shrink-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5" : ""
        }`}
      >
        <p className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
          No funds disbursed. A facility is created only after the farm confirms terms.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            <span className="font-mono">{listing.cycle_name}</span> · Schema v{listing.snapshot_schema_version}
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
              {isFunded ? "Pledging closed" : stateLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListingCard;
