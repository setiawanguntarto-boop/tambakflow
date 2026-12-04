import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatIDR, WipTimelinePoint } from "@/lib/odooClient";

interface PhChartProps {
  timeline: WipTimelinePoint[];
  pondCode: string;
}

const PhChart = ({ timeline, pondCode }: PhChartProps) => {
  if (!timeline || timeline.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
        No WIP valuation timeline entries posted yet for {pondCode}.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="mb-4">
        <h3 className="text-base font-bold text-slate-900">
          Cumulative Biological WIP (11510) vs. Projected Harvest Value
        </h3>
        <p className="text-xs text-slate-500">
          PSAK 69 carrying cost build-up across Days of Culture (DOC) for {pondCode}
        </p>
      </div>

      <div className="w-full h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={timeline} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
            <defs>
              <linearGradient id="wipGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0f766e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="doc"
              tickFormatter={(v) => `DOC ${v}`}
              tick={{ fontSize: 11, fill: "#64748b" }}
            />
            <YAxis
              tickFormatter={(v) => `${(Number(v) / 1_000_000).toFixed(0)}M`}
              tick={{ fontSize: 11, fill: "#64748b" }}
            />
            <Tooltip
              formatter={(value: number, name: string) => [
                formatIDR(value),
                name === "cumulative_wip_idr" ? "Cumulative WIP (11510)" : "Projected Harvest Value",
              ]}
              labelFormatter={(label) => `DOC ${label}`}
            />
            <Legend
              formatter={(value) =>
                value === "cumulative_wip_idr" ? "Cumulative WIP Cost (11510)" : "Projected Harvest Value"
              }
            />
            <Area
              type="monotone"
              dataKey="projected_value_idr"
              stroke="#2563eb"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#projGrad)"
            />
            <Area
              type="monotone"
              dataKey="cumulative_wip_idr"
              stroke="#0f766e"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#wipGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PhChart;
