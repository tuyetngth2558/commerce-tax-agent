import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import { formatVnd } from "../features/formatters";

function money(value) {
  return `${formatVnd(value || 0)} đ`;
}

export default function Frame04Dashboard({
  onNavigate,
  dashboardData,
  taxResponse,
  extraction,
  alerts = [],
  jobId,
  selectedFiles = [],
  onExportReport,
}) {
  const taxResult = taxResponse?.tax_result || {};
  const csvResult = extraction?.csv_result || {};
  const ocrResult = extraction?.ocr_result || null;
  const currentFiles = jobId
    ? selectedFiles.filter((item) => item.jobId === jobId)
    : selectedFiles;
  const currentCsvFile = currentFiles.find((item) => item.type === "CSV");
  const currentDocumentFile = currentFiles.find((item) => item.type !== "CSV");
  const revenue = dashboardData?.revenue ?? "0";
  const tax = dashboardData?.tax ?? "0";
  const alertCount = dashboardData?.alerts ?? String(alerts.length || 0);
  const thresholdPct = Math.min(100, Math.max(0, Number(dashboardData?.pct_of_threshold || 0)));

  const kpis = [
    {
      label: "Doanh thu quy đổi năm",
      value: revenue,
      meta: `${thresholdPct.toFixed(1)}% so với ngưỡng 500.000.000 đ.`,
      color: "from-blue-50 to-white",
      accent: "#2563eb",
      bar: thresholdPct,
    },
    {
      label: "Tổng thuế phải nộp",
      value: tax,
      meta: "Tổng GTGT và TNCN còn phải nộp sau khấu trừ.",
      color: "from-emerald-50 to-white",
      accent: "#10b981",
      bar: Math.min(100, Number(taxResult?.total_tax_due || 0) / 10_000_000 * 100),
    },
    {
      label: "Số cảnh báo",
      value: alertCount,
      meta: "Nhấn để xem cảnh báo dữ liệu.",
      color: "from-amber-50 to-white",
      accent: "#f59e0b",
      bar: Math.min(100, Number(alertCount || 0) * 25),
      onClick: () => onNavigate?.("Alerts"),
    },
  ];

  const taxRows = [
    { label: "GTGT", value: money(taxResult.gtgt_due) },
    { label: "TNCN", value: money(taxResult.tncn_due) },
    {
      label: "Đã khấu trừ",
      value: money((taxResult.tax_withheld_gtgt || 0) + (taxResult.tax_withheld_tncn || 0)),
    },
    { label: "Còn phải nộp", value: money(taxResult.total_tax_due), highlight: true },
  ];

  const activity = [
    currentCsvFile
      ? `CSV: ${currentCsvFile.name}${csvResult?.row_count ? ` - ${csvResult.row_count} dòng` : ""}`
      : null,
    currentDocumentFile
      ? `Chứng từ: ${currentDocumentFile.name}${ocrResult ? " - OCR hoàn tất" : " - chưa có kết quả OCR"}`
      : null,
    taxResponse?.status === "done" && csvResult?.row_count
      ? "Đã tính thuế từ dữ liệu CSV"
      : null,
  ].filter(Boolean);

  return (
    <AppShell activeMenu="Dashboard" onNavigate={onNavigate}>
      <Topbar
        crumbs="Trang chủ / Dashboard"
        actions={[
          {
            label: "Xuất báo cáo",
            variant: "secondary",
            onClick: onExportReport,
            disabled: !jobId,
          },
          { label: "Xem giải thích", variant: "primary", onClick: () => onNavigate?.("Explain") },
        ]}
      />

      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold tracking-tight text-slate-900">Dashboard</h3>
          <p className="mt-1.5 text-sm text-slate-500">Tổng quan doanh thu, thuế và cảnh báo theo dữ liệu backend đã xử lý.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-emerald-700">{dashboardData?.statusText || "Chưa có dữ liệu"}</span>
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
              <p className="mb-2 text-xs text-slate-500">{kpi.label}</p>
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
        <div className="overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Doanh thu hiện tại</p>
          </div>
          <div className="p-4">
            <div className="mb-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs text-blue-700">
                Thời gian: {csvResult.period || "N/A"}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
                {csvResult.platform_name || "CSV"}
              </span>
            </div>
            <div className="space-y-2">
              {[
                { label: "Doanh thu", value: money(taxResult.net_revenue) },
                { label: "Thuế phải nộp", value: money(taxResult.total_tax_due)},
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
            <p className="mt-10 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-400">
              Doanh thu và thuế phải nộp tính đến thời điểm hiện tại.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Tóm tắt thuế</p>
          </div>
          <div className="space-y-2 p-4">
            {taxRows.map((row) => (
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

      <div className="overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
        <div className="border-b border-slate-200 px-4 py-3.5">
          <p className="text-sm font-semibold text-slate-900">Hoạt động</p>
        </div>
        <div className="space-y-2 p-4">
          {(activity.length > 0 ? activity : ["Chưa có kết quả xử lý từ backend"]).map((log) => (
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
