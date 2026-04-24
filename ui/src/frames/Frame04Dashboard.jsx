import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import { formatCurrency } from "../features/formatters";

/**
 * Frame 04 – Dashboard Clean (normal / no alerts active)
 * KPI row + Revenue Card + Tax Summary + Activity
 */
export default function Frame04Dashboard({ onNavigate, dashboardData }) {
  const revenue = dashboardData?.revenue ?? "1.641.600.000";
  const tax = dashboardData?.tax ?? "2.052.000";
  const alerts = dashboardData?.alerts ?? "2";

  return (
    <AppShell activeMenu="Dashboard" onNavigate={onNavigate}>
      <Topbar
        crumbs="Home / Dashboard"
        actions={[
          { label: "Xuất báo cáo", variant: "secondary" },
          { label: "Xem giải thích", variant: "primary", onClick: () => onNavigate?.("Explain") },
        ]}
      />

      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Dashboard</h3>
          <p className="mt-1.5 text-sm text-white/45">Tổng quan doanh thu, thuế và cảnh báo theo dữ liệu đã xử lý.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-emerald-400 font-medium">Trong ngưỡng</span>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {[
          {
            label: "Doanh thu quy đổi năm",
            value: revenue,
            meta: "Doanh thu quy đổi năm đang được theo dõi.",
            color: "from-indigo-500/15 to-violet-500/10",
            accent: "#818cf8",
            bar: 28,
          },
          {
            label: "Tổng thuế phải nộp",
            value: tax,
            meta: "Estimated tax + remaining due.",
            color: "from-emerald-500/15 to-teal-500/10",
            accent: "#34d399",
            bar: 12,
          },
          {
            label: "Số cảnh báo",
            value: alerts,
            meta: "Discrepancy + threshold monitoring.",
            color: "from-amber-500/15 to-orange-500/10",
            accent: "#fbbf24",
            bar: 60,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 ${kpi.color}`}
            style={{ border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <p className="text-xs text-white/45 mb-2">{kpi.label}</p>
            <p className="font-heading text-3xl font-bold text-white">{kpi.value}</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${kpi.bar}%`, background: kpi.accent }}
              />
            </div>
            <p className="mt-2 text-xs text-white/35">{kpi.meta}</p>
          </div>
        ))}
      </div>

      {/* Two-col: Revenue + Tax */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Revenue Card */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="border-b border-white/5 px-4 py-3.5">
            <p className="text-sm font-semibold text-white">Revenue Card</p>
          </div>
          <div className="p-4">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1 text-xs text-white/50">Doanh thu quy đổi năm</span>
              <span className="rounded-full border border-white/10 bg-white/4 px-3 py-1 text-xs text-white/50">Ngưỡng 500.000.000</span>
            </div>
            {/* Progress bar */}
            <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
              <div className="h-full w-[88%] rounded-full" style={{ background: "linear-gradient(90deg, #d97706, #fbbf24)" }} />
            </div>
            <p className="mt-3 text-xs text-white/35 leading-relaxed">
              Còn trong ngưỡng, nhưng cần theo dõi nếu dữ liệu tăng.
            </p>
          </div>
        </div>

        {/* Tax Summary */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="border-b border-white/5 px-4 py-3.5">
            <p className="text-sm font-semibold text-white">Tax Summary Card</p>
          </div>
          <div className="p-4 space-y-2">
            {[
              { label: "GTGT", value: "1.430.000 ₫" },
              { label: "TNCN", value: "715.000 ₫" },
              { label: "Đã khấu trừ", value: "0 ₫" },
              { label: "Còn phải nộp", value: "2.145.000 ₫", highlight: true },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl px-4 py-2.5"
                style={{
                  background: row.highlight ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${row.highlight ? "rgba(99,102,241,0.2)" : "transparent"}`,
                }}
              >
                <p className="text-xs text-white/45">{row.label}</p>
                <p className={`font-heading text-base font-bold ${row.highlight ? "text-indigo-300" : "text-white"}`}>
                  {row.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Activity</p>
        </div>
        <div className="p-4 space-y-2">
          {["Đã tải dữ liệu", "VLM hoàn tất", "Đã tính thuế"].map((log, i) => (
            <div
              key={i}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5"
              style={{ background: "rgba(255,255,255,0.03)" }}
            >
              <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-400" />
              <p className="text-xs text-white/55">{log}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
