import { ExternalLink, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import WhatsAppMockup from "@/components/WhatsAppMockup";
import DashboardMain from "@/components/DashboardMain";
import { ODOO_WEB_URL } from "@/lib/odooClient";

const Dashboard = () => {
  return (
    <div className="min-h-screen bg-slate-50/70">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-screen-2xl mx-auto px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Shrimp Open Ledger
              </h1>
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Odoo 19 CE · PSAK 69 Live
              </Badge>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Bankable Biological Asset WIP Valuation, Area × DPP Overhead Absorption &amp; Gated Supply-Chain Financing Cockpit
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
            <WhatsAppMockup />
          </div>

          {/* Right Side: Bankable Open Ledger Cockpit */}
          <div className="flex-1 min-w-0 w-full">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 md:p-6">
              <DashboardMain />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
