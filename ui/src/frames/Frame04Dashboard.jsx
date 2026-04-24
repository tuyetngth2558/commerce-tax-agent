import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";

export default function Frame04Dashboard({ onNavigate, dashboardData }) {
  const revenue = dashboardData?.revenue ?? "1.641.600.000";
  const tax = dashboardData?.tax ?? "2.052.000";
  const alerts = dashboardData?.alerts ?? "2";

  const kpis = [
    {
      label: "Doanh thu quy đổi năm",
      value: revenue,
      meta: "Doanh thu quy đổi năm đang được theo dõi.",
      color: "from-blue-50 to-white",
      accent: "#2563eb",
      bar: 28,
    },
    {
      label: "Tổng thuế phải nộp",
      value: tax,
      meta: "Ước tính thuế và số còn phải nộp.",
      color: "from-emerald-50 to-white",
      accent: "#10b981",
      bar: 12,
    },
    {
      label: "Số cảnh báo",
      value: alerts,
      meta: "Nhấn để xem cảnh báo dữ liệu.",
      color: "from-amber-50 to-white",
      accent: "#f59e0b",
      bar: 60,
      onClick: () => onNavigate?.("Alerts"),
    },
  ];

  return (
    <AppShell activeMenu="Dashboard" onNavigate={onNavigate}>
      <Topbar
        crumbs="Trang chủ / Dashboard"
        actions={[
          { label: "Xuất báo cáo", variant: "secondary" },
          { label: "Xem giải thích", variant: "primary", onClick: () => onNavigate?.("Explain") },
        ]}
      />

      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-slate-900 tracking-tight">Dashboard</h3>
          <p className="mt-1.5 text-sm text-slate-500">Tổng quan doanh thu, thuế và cảnh báo theo dữ liệu đã xử lý.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-emerald-700 font-medium">Trong ngưỡng</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {kpis.map((kpi) => {
          const Wrapper = kpi.onClick ? "button" : "div";
          return (
            <Wrapper
              key={kpi.label}
              onClick={kpi.onClick}
              className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-left ${kpi.color} ${kpi.onClick ? "cursor-pointer hover:border-blue-300 hover:shadow-md" : ""}`}
              style={{ border: "1px solid rgba(148,163,184,0.22)" }}
            >
              <p className="text-xs text-slate-500 mb-2">{kpi.label}</p>
              <p className="font-heading text-3xl font-bold text-slate-900">{kpi.value}</p>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full" style={{ width: `${kpi.bar}%`, background: kpi.accent }} />
              </div>
              <p className="mt-2 text-xs text-slate-500">{kpi.meta}</p>
            </Wrapper>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl overflow-hidden bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Doanh thu</p>
          </div>
          <div className="p-4">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs text-blue-700">Doanh thu quy đổi năm</span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">Ngưỡng 500.000.000</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div className="h-full w-[88%] rounded-full" style={{ background: "linear-gradient(90deg, #2563eb, #93c5fd)" }} />
            </div>
            <p className="mt-3 text-xs text-slate-500 leading-relaxed">
              Còn trong ngưỡng, nhưng cần theo dõi nếu dữ liệu tăng.
            </p>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Tóm tắt thuế</p>
          </div>
          <div className="p-4 space-y-2">
            {[
              { label: "GTGT", value: "1.430.000 đ" },
              { label: "TNCN", value: "715.000 đ" },
              { label: "Đã khấu trừ", value: "0 đ" },
              { label: "Còn phải nộp", value: "2.145.000 đ", highlight: true },
            ].map((row) => (
              <div
                key={row.label}
                className={`flex items-center justify-between rounded-xl px-4 py-2.5 ${row.highlight ? "border border-blue-100 bg-blue-50" : "bg-slate-50"}`}
              >
                <p className="text-xs text-slate-500">{row.label}</p>
                <p className={`font-heading text-base font-bold ${row.highlight ? "text-blue-700" : "text-slate-900"}`}>
                  {row.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
        <div className="border-b border-slate-200 px-4 py-3.5">
          <p className="text-sm font-semibold text-slate-900">Hoạt động</p>
        </div>
        <div className="p-4 space-y-2">
          {["Đã tải dữ liệu", "VLM hoàn tất", "Đã tính thuế"].map((log) => (
            <div key={log} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
              <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500" />
              <p className="text-xs text-slate-600">{log}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
