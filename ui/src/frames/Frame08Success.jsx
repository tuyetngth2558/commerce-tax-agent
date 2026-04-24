import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

/**
 * Frame 08 – Recalculated Success
 * After correction: success toast + updated KPI + updated alerts + activity
 */
export default function Frame08Success({ onNavigate, dashboardData }) {
  const revenue = dashboardData?.revenue ?? "143.000.000";
  const tax = dashboardData?.tax ?? "2.145.000";
  const alerts = dashboardData?.alerts ?? "1";

  return (
    <AppShell activeMenu="Dashboard" onNavigate={onNavigate}>
      {/* Success Toast */}
      <div
        className="flex items-center gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-5 py-3.5 animate-slide-down"
      >
        <svg className="h-5 w-5 flex-shrink-0 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm font-semibold text-emerald-400">Đã cập nhật dữ liệu và tính lại kết quả thành công</p>
      </div>

      <Topbar
        crumbs="Home / Dashboard / Updated"
        actions={[
          { label: "Xem log", variant: "secondary" },
          { label: "Mở cảnh báo", variant: "primary", onClick: () => onNavigate?.("Warning") },
        ]}
      />

      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Kết quả đã được cập nhật</h3>
          <p className="mt-1.5 text-sm text-white/45">KPI và cảnh báo được tính lại theo giá trị đã sửa.</p>
        </div>
      </div>

      {/* KPI Row – Updated */}
      <div className="grid gap-4 lg:grid-cols-3">
        {[
          { label: "Doanh thu quy đổi năm", value: revenue, color: "from-indigo-500/15", accent: "#818cf8" },
          { label: "Tổng thuế phải nộp", value: tax, color: "from-emerald-500/15", accent: "#34d399" },
          { label: "Số cảnh báo", value: alerts, color: "from-amber-500/15", accent: "#fbbf24" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 ${kpi.color}`}
            style={{ border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <p className="text-xs text-white/40 mb-2">{kpi.label}</p>
            <p className="font-heading text-3xl font-bold text-white">{kpi.value}</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
              <div className="h-full w-1/2 rounded-full" style={{ background: kpi.accent }} />
            </div>
          </div>
        ))}
      </div>

      {/* Updated Alerts */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Updated Alerts</p>
        </div>
        <div className="p-4">
          <div className="alert-card warning">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <p className="text-sm font-semibold text-amber-400">THRESHOLD_500M_EXCEEDED</p>
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-400">medium</span>
            </div>
            <p className="text-xs text-white/40 leading-relaxed">
              Alerts được cập nhật lại theo dữ liệu mới. Discrepancy đã được giải quyết.
            </p>
          </div>
        </div>
      </div>

      {/* Updated Activity */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Updated Activity</p>
        </div>
        <div className="p-4 space-y-2">
          {[
            "Người dùng đã sửa trường Tổng tiền",
            "Hệ thống đã tính lại kết quả",
          ].map((log, i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.03)" }}>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <p className="text-xs text-white/55">{log}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
