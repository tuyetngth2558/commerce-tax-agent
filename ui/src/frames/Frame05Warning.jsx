import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

const alertCopy = {
  DATA_DISCREPANCY: {
    title: "Lệch dữ liệu giữa CSV và chứng từ",
    detail: "Số tiền trên chứng từ và dữ liệu CSV đang lệch quá ngưỡng kiểm tra.",
  },
  THRESHOLD_500M_EXCEEDED: {
    title: "Doanh thu gần hoặc vượt ngưỡng",
    detail: "Doanh thu quy đổi năm cần được theo dõi theo ngưỡng 500.000.000 đ.",
  },
};

export default function Frame05Warning({ onNavigate, alerts = [] }) {
  const defaultAlerts = alerts.length > 0 ? alerts : [
    {
      type: "DATA_DISCREPANCY",
      severity: "high",
      message: "Số tiền trên hóa đơn và dữ liệu CSV đang lệch quá ngưỡng 5.000.000 đ.",
      actionLabel: "Xem giải thích",
    },
    {
      type: "THRESHOLD_500M_EXCEEDED",
      severity: "medium",
      message: "Ngưỡng doanh thu đang được theo dõi theo số liệu quy đổi năm.",
      actionLabel: "Xem giải thích",
    },
  ];

  const highCount = defaultAlerts.filter((alert) => alert.severity === "high").length;

  return (
    <AppShell activeMenu="Dashboard" onNavigate={onNavigate}>
      <Topbar
        crumbs="Trang chủ / Dashboard / Cảnh báo"
        actions={[
          { label: "Về dashboard", variant: "secondary", onClick: () => onNavigate?.("Dashboard") },
          { label: "Giải thích luật", variant: "primary", onClick: () => onNavigate?.("Explain") },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <section className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-white p-6" style={{ border: "1px solid rgba(147,197,253,0.55)" }}>
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                Cần kiểm tra
              </span>
              <h3 className="mt-4 font-heading text-2xl font-bold tracking-tight text-slate-950">Cảnh báo dữ liệu</h3>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Các cảnh báo dưới đây giúp bạn nhìn nhanh điểm lệch giữa dữ liệu upload, kết quả OCR và quy tắc tính thuế.
              </p>
            </div>
            <Button variant="outline" onClick={() => onNavigate?.("Dashboard")}>
              Về dashboard
            </Button>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Tổng cảnh báo", value: defaultAlerts.length, tone: "text-blue-700 bg-blue-50" },
              { label: "Mức cao", value: highCount, tone: "text-red-700 bg-red-50" },
              { label: "Đang chờ xử lý", value: defaultAlerts.length, tone: "text-amber-700 bg-amber-50" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-white p-4 shadow-sm" style={{ border: "1px solid rgba(148,163,184,0.18)" }}>
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className={`mt-3 inline-flex min-w-12 justify-center rounded-xl px-3 py-1.5 font-heading text-2xl font-bold ${item.tone}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <aside className="rounded-2xl bg-white p-5" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <p className="text-sm font-semibold text-slate-900">Ưu tiên xử lý</p>
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-red-100 bg-red-50 p-3">
              <p className="text-xs font-semibold text-red-700">1. Kiểm tra số tiền OCR</p>
              <p className="mt-1 text-xs leading-5 text-red-700/75">Đối chiếu chứng từ với dòng dữ liệu CSV.</p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
              <p className="text-xs font-semibold text-blue-700">2. Xem căn cứ luật</p>
              <p className="mt-1 text-xs leading-5 text-blue-700/75">Mở phần giải thích để hiểu rule đang áp dụng.</p>
            </div>
          </div>
        </aside>
      </div>

      <div className="rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">Danh sách cảnh báo</p>
            <p className="mt-1 text-xs text-slate-500">Nhấn “Xem giải thích” để mở trang căn cứ luật.</p>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {defaultAlerts.map((alert, index) => {
            const isHigh = alert.severity === "high";
            const copy = alertCopy[alert.type] || {
              title: alert.type,
              detail: alert.message,
            };

            return (
              <div key={`${alert.type}-${index}`} className="grid gap-4 p-5 md:grid-cols-[44px_1fr_auto] md:items-start">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${isHigh ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"}`}>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.007M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-heading text-base font-semibold text-slate-900">{copy.title}</h4>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${isHigh ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                      {isHigh ? "Cao" : "Trung bình"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{alert.message || copy.detail}</p>
                  <p className="mt-2 text-xs text-slate-400">{alert.type}</p>
                </div>
                <Button size="sm" variant={isHigh ? "danger" : "secondary"} onClick={() => onNavigate?.("Explain")}>
                  {alert.actionLabel || "Xem giải thích"}
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
