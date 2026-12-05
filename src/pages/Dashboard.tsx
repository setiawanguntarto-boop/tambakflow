import { useState } from "react";
import { ExternalLink, Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import WhatsAppMockup, { type WaCommandEvent } from "@/components/WhatsAppMockup";
import DashboardMain from "@/components/DashboardMain";
import { ODOO_WEB_URL } from "@/lib/odooClient";

const Dashboard = () => {
  const [lastEvent, setLastEvent] = useState<WaCommandEvent | null>(null);

  return (
    <div className="min-h-screen bg-slate-50/70">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-screen-2xl mx-auto px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Shrimp Open Ledger
              </h1>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="About Odoo 19 CE Live Ledger accounting basis"
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Odoo 19 CE · Live Ledger</span>
                    <Info className="w-3 h-3 opacity-75" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs p-3 text-left text-xs leading-relaxed">
                  Journals post live to Odoo 19 CE. Shrimp WIP (11510) is carried at accumulated cost; PSAK 69 fair value less costs to sell is recognised at harvest.
                </TooltipContent>
              </Tooltip>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Biological Asset WIP at Cost (11510), Area × DPP Overhead Absorption &amp; Gated Supply-Chain Financing Cockpit
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" asChild>
              <a
                href={`${ODOO_WEB_URL}/odoo/action-aqua_core_ledger.aqua_pond_cycle_action`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Pond Cycles in Odoo
                <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
              </a>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Content */}
      <div className="max-w-screen-2xl mx-auto p-4 md:p-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Side: Live WhatsApp Field Simulator */}
          <div className="lg:w-[360px] xl:w-[390px] w-full flex-shrink-0">
            <WhatsAppMockup onCommandResult={setLastEvent} />
          </div>

          {/* Right Side: Open Ledger Cockpit */}
          <div className="flex-1 min-w-0 w-full">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 md:p-6">
              <DashboardMain lastEvent={lastEvent} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
