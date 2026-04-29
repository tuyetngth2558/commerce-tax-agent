import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import { formatCurrency } from "../features/formatters";

const INDUSTRY_LABELS = {
  goods: "Phân phối, cung cấp hàng hóa",
  hang_hoa: "Phân phối, cung cấp hàng hóa",
  hanghoa: "Phân phối, cung cấp hàng hóa",
  distribution: "Phân phối, cung cấp hàng hóa",
  retail: "Bán lẻ hàng hóa",
  wholesale: "Bán buôn hàng hóa",
  services: "Dịch vụ",
  service: "Dịch vụ",
  dich_vu: "Dịch vụ",
  dichvu: "Dịch vụ",
  manufacturing: "Sản xuất, dịch vụ gắn với hàng hóa",
  san_xuat: "Sản xuất, dịch vụ gắn với hàng hóa",
  sanxuat: "Sản xuất, dịch vụ gắn với hàng hóa",
  transport: "Vận tải",
  transportation: "Vận tải",
  van_tai: "Vận tải",
  vantai: "Vận tải",
  transport_attached_to_goods: "Vận tải, dịch vụ có gắn với hàng hóa",
  other: "Hoạt động kinh doanh khác",
};

function getIndustryLabel(value) {
  if (!value || value === "N/A") return "Chưa xác định";
  const normalized = String(value).trim().toLowerCase().replace(/[\s-]+/g, "_");
  return INDUSTRY_LABELS[normalized] || String(value);
}

function valueOrPending(value, formatter = (item) => item) {
  if (value === undefined || value === null || value === "" || value === "N/A") {
    return "Chưa có dữ liệu";
  }
  return formatter(value);
}

function SourceRow({ label, value, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-50 text-slate-700 border-slate-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
  };

  return (
    <div className={`rounded-xl border px-3 py-2.5 ${tones[tone] || tones.slate}`}>
      <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 break-all text-xs font-semibold">{value || "Không có"}</p>
    </div>
  );
}

export default function Frame03Process({
  onNavigate,
  extraction,
  loading,
  jobId,
  selectedFiles = [],
}) {
  const csv = extraction?.csv_result || null;
  const ocr = extraction?.ocr_result || null;
  const hasCsv = Boolean(csv && Number(csv.row_count || 0) > 0);
  const hasOcr = Boolean(ocr);
  const currentFiles = jobId
    ? selectedFiles.filter((item) => item.jobId === jobId)
    : selectedFiles;
  const csvFile = currentFiles.find((item) => item.type === "CSV");
  const documentFile = currentFiles.find((item) => item.type !== "CSV");
  const canCompare = hasCsv && hasOcr;
  const delta = canCompare
    ? Math.abs(Number(csv.revenue_raw || 0) - Number(ocr.total || 0))
    : null;

  return (
    <AppShell activeMenu="Process" onNavigate={onNavigate}>
      <Topbar
        crumbs="Trang chủ / Xử lý dữ liệu / Review"
        actions={[
          { label: loading ? "Đang xử lý" : extraction ? "Đã xử lý" : "Chưa có kết quả", variant: "secondary" },
          { label: "Tính thuế", variant: "primary", onClick: () => onNavigate?.("Dashboard"), disabled: !extraction },
        ]}
      />

      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold tracking-tight text-slate-900">Xử lý dữ liệu</h3>
          <p className="mt-1.5 text-sm text-slate-500">
            Màn này hiển thị dữ liệu trả về từ backend qua endpoint extraction, không dùng mockData.
          </p>
        </div>
        <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${loading ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${loading ? "animate-pulse bg-amber-500" : "bg-emerald-500"}`} />
          <span className={`text-xs font-medium ${loading ? "text-amber-700" : "text-emerald-700"}`}>
            {loading ? "Đang xử lý" : extraction ? "Đã có dữ liệu backend" : "Chưa chạy pipeline"}
          </span>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-3" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
        <SourceRow label="Job hiện tại" value={jobId || "Chưa có job"} tone="blue" />
        <SourceRow label="CSV input" value={csvFile?.name || "Chưa gắn CSV vào job"} tone={csvFile ? "emerald" : "slate"} />
        <SourceRow label="Chứng từ input" value={documentFile?.name || "Chưa gắn chứng từ vào job"} tone={documentFile ? "emerald" : "slate"} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Dữ liệu CSV</p>
          </div>
          <div className="space-y-3 p-4">
            {[
              { label: "Doanh thu ban đầu", value: valueOrPending(csv?.revenue_raw, formatCurrency) },
              { label: "Phí nền tảng", value: valueOrPending(csv?.platform_fees, formatCurrency) },
              { label: "Hoàn tiền", value: valueOrPending(csv?.refunds, formatCurrency) },
              { label: "Ngành nghề", value: getIndustryLabel(csv?.industry) },
              { label: "Thời gian", value: valueOrPending(csv?.period) },
            ].map((row) => (
              <div key={row.label} className="rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500">{row.label}</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{row.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Tài liệu OCR</p>
          </div>
          <div className="p-4">
            <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/40 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-white">
                <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-6a2.25 2.25 0 0 0-2.25-2.25h-10.5A2.25 2.25 0 0 0 4.5 8.25v7.5A2.25 2.25 0 0 0 6.75 18h6" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="m15 18 2.25 2.25L21 15.75" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-700">{hasOcr ? "OCR đã trả kết quả" : "Chưa có kết quả OCR"}</p>
              <p className="text-[11px] text-slate-500">{documentFile?.name || "Không có file chứng từ trong job này"}</p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Trường trích xuất OCR</p>
          </div>
          <div className="space-y-2 p-4">
            {[
              { label: "Tổng tiền", value: valueOrPending(ocr?.total, formatCurrency), badge: hasOcr ? "Backend" : "Chờ", badgeColor: hasOcr ? "text-emerald-700 bg-emerald-50" : "text-slate-600 bg-slate-100" },
              { label: "Ngày chứng từ", value: valueOrPending(ocr?.issue_date), badge: hasOcr ? "Backend" : "Chờ", badgeColor: hasOcr ? "text-emerald-700 bg-emerald-50" : "text-slate-600 bg-slate-100" },
              { label: "Mã số thuế", value: valueOrPending(ocr?.withholding_org_tax_code), badge: hasOcr ? "Backend" : "Chờ", badgeColor: hasOcr ? "text-emerald-700 bg-emerald-50" : "text-slate-600 bg-slate-100" },
            ].map((field) => (
              <div key={field.label} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">{field.label}</p>
                  <p className="mt-0.5 break-words text-sm font-semibold text-slate-900">{field.value}</p>
                </div>
                <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${field.badgeColor}`}>
                  {field.badge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
        <div className="border-b border-slate-200 px-4 py-3.5">
          <p className="text-sm font-semibold text-slate-900">Đối soát dữ liệu</p>
        </div>
        <div className="grid gap-0 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { label: "Tổng doanh thu CSV", value: hasCsv ? formatCurrency(csv.revenue_raw || 0) : "Chưa có CSV trong job", color: "text-slate-900" },
            { label: "Số tiền OCR", value: hasOcr ? formatCurrency(ocr.total || 0) : "Chưa có OCR trong job", color: "text-slate-900" },
            { label: "Chênh lệch", value: canCompare ? formatCurrency(delta) : "Cần cả CSV + OCR", color: canCompare && delta > 0 ? "text-red-600" : "text-slate-900" },
          ].map((metric) => (
            <div key={metric.label} className="px-6 py-5">
              <p className="mb-2 text-xs text-slate-500">{metric.label}</p>
              <p className={`font-heading text-xl font-bold ${metric.color}`}>{metric.value}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
