import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

/**
 * Frame 05 – Dashboard Warning
 * Alert banners + alert list with severity cards
 */
export default function Frame05Warning({ onNavigate, alerts = [] }) {
  const defaultAlerts = alerts.length > 0 ? alerts : [
    {
      type: "DATA_DISCREPANCY",
      severity: "high",
      message: "Số tiền trên hóa đơn và dữ liệu CSV đang lệch quá ngưỡng 5.000.000 VND.",
      actionLabel: "Xem giải thích",
    },
    {
      type: "THRESHOLD_500M_EXCEEDED",
      severity: "medium",
      message: "Ngưỡng doanh thu đang được theo dõi theo số liệu quy đổi năm.",
      actionLabel: "Xem giải thích",
    },
  ];

  return (
    <AppShell activeMenu="Dashboard" onNavigate={onNavigate}>
      <Topbar
        crumbs="Home / Dashboard / Alerts"
        actions={[
          { label: "Xem log", variant: "secondary" },
          { label: "Mở Explain Tax", variant: "primary", onClick: () => onNavigate?.("Explain") },
        ]}
      />

      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Cảnh báo dữ liệu</h3>
          <p className="mt-1.5 text-sm text-white/45">
            Hiển thị warning khi dữ liệu CSV và VLM không khớp hoặc doanh thu chạm ngưỡng.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
          <span className="text-xs text-red-400 font-medium">Warning</span>
        </div>
      </div>

      {/* Alert Banner Row */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Alert Banner Row</p>
        </div>
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <div className="alert-card danger">
            <p className="font-semibold text-red-400 mb-1">Phát hiện lệch dữ liệu giữa CSV và VLM</p>
            <p className="text-xs text-white/40 leading-relaxed">
              Số tiền trên chứng từ và dữ liệu CSV đang lệch quá ngưỡng 5.000.000 VND.
            </p>
          </div>
          <div className="alert-card warning">
            <p className="font-semibold text-amber-400 mb-1">Doanh thu đã vượt/gần ngưỡng 500.000.000 VND</p>
            <p className="text-xs text-white/40 leading-relaxed">
              Ngưỡng doanh thu đang được theo dõi theo số liệu quy đổi năm.
            </p>
          </div>
        </div>
      </div>

      {/* Alert List */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Alert List</p>
        </div>
        <div className="p-4 space-y-3">
          {defaultAlerts.map((alert, i) => {
            const isDanger = alert.severity === "high";
            return (
              <div key={i} className={`alert-card ${isDanger ? "danger" : "warning"}`}>
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${isDanger ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400"}`}
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className={`text-sm font-semibold ${isDanger ? "text-red-400" : "text-amber-400"}`}>
                        {alert.type}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${isDanger ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400"}`}
                      >
                        {alert.severity}
                      </span>
                    </div>
                    <p className="text-xs text-white/45 leading-relaxed">{alert.message}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={isDanger ? "danger" : "secondary"}
                    onClick={() => onNavigate?.("Explain")}
                    className="flex-shrink-0"
                  >
                    {alert.actionLabel}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
