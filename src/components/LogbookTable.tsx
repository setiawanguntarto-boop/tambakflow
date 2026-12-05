import { Badge } from "@/components/ui/badge";
import {
  formatIDR,
  HarvestEventItem,
  JournalLineItem,
  OverheadLineItem,
} from "@/lib/odooClient";

interface LogbookTableProps {
  journalLines: JournalLineItem[];
  overheadLines: OverheadLineItem[];
  harvests: HarvestEventItem[];
}

const LogbookTable = ({ journalLines, overheadLines, harvests }: LogbookTableProps) => {
  return (
    <div className="space-y-6">
      {/* Overhead Absorption (Area m² x DPP) */}
      {overheadLines.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-900">
              Overhead Absorption (Area m² × DPP · Largest Remainder Rounding)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50/70 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Pool</th>
                  <th className="px-4 py-2.5 font-semibold">Period</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Area × DPP</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Share</th>
                  <th className="px-4 py-2.5 font-semibold text-right">BL (52910)</th>
                  <th className="px-4 py-2.5 font-semibold text-right">BTL (52920)</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Total Absorbed</th>
                  <th className="px-4 py-2.5 font-semibold">Target GL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overheadLines.map((oh) => (
                  <tr key={oh.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">{oh.pool_name}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {oh.date_from} → {oh.date_to}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {oh.area_m2.toLocaleString("id-ID")} × {oh.dpp_days}d
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{oh.share_pct.toFixed(1)}%</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatIDR(oh.bl_alloc)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatIDR(oh.btl_alloc)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-bold text-slate-900">
                      {formatIDR(oh.total_alloc)}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={oh.is_idle ? "secondary" : "outline"} className="font-mono text-xs">
                        {oh.target_account_code} {oh.is_idle ? "(Idle)" : "(WIP)"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Harvest Events (Partial & Total HPP) */}
      {harvests.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-900">
              Harvest Events &amp; Proportional HPP (PSAK 69 ¶13)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50/70 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Event</th>
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Type</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Kg (Size)</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Revenue (41100)</th>
                  <th className="px-4 py-2.5 font-semibold text-right">HPP (51100)</th>
                  <th className="px-4 py-2.5 font-semibold text-right">HPP / kg</th>
                  <th className="px-4 py-2.5 font-semibold">Status / Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {harvests.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">{h.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{h.date}</td>
                    <td className="px-4 py-2.5 capitalize">{h.harvest_type}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {h.harvested_kg.toLocaleString("id-ID")} kg ({h.size_count})
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700 font-semibold">
                      {formatIDR(h.revenue_amount)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatIDR(h.hpp_amount)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-bold">{formatIDR(h.hpp_per_kg)}</td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant={h.state === "posted" ? "default" : "secondary"}
                        className={h.state === "posted" ? "bg-emerald-600 text-xs" : "text-xs"}
                      >
                        {h.state.toUpperCase()} {h.invoice_name ? `· ${h.invoice_name}` : ""}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Double-Entry PSAK 69 Journal Lines */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Live Double-Entry PSAK 69 Journal Lines (Odoo 19 General Ledger)
          </h3>
          <span className="text-xs text-slate-500">{journalLines.length} posted lines</span>
        </div>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50/90 text-slate-600 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Date</th>
                <th className="px-4 py-2.5 font-semibold">Journal Entry</th>
                <th className="px-4 py-2.5 font-semibold">Account</th>
                <th className="px-4 py-2.5 font-semibold">Label</th>
                <th className="px-4 py-2.5 font-semibold text-right">Debit</th>
                <th className="px-4 py-2.5 font-semibold text-right">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {journalLines.map((line) => (
                <tr key={line.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono text-slate-600 whitespace-nowrap">{line.date}</td>
                  <td className="px-4 py-2 font-mono font-semibold text-slate-800 whitespace-nowrap">
                    {line.move_name}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <span className="font-mono font-bold text-emerald-800 mr-1.5">{line.account_code}</span>
                    <span className="text-slate-600">{line.account_name}</span>
                  </td>
                  <td className="px-4 py-2 text-slate-700 max-w-xs truncate" title={line.label}>
                    {line.label}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-slate-900 whitespace-nowrap">
                    {line.debit > 0 ? formatIDR(line.debit) : "—"}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-slate-900 whitespace-nowrap">
                    {line.credit > 0 ? formatIDR(line.credit) : "—"}
                  </td>
                </tr>
              ))}
              {journalLines.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    No posted journal lines found for this cycle yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LogbookTable;
