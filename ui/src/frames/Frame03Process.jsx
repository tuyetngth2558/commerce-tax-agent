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
  const normalized = String(value)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  return INDUSTRY_LABELS[normalized] || String(value);
}

export default function Frame03Process({ onNavigate, extraction, loading }) {
  const csv = extraction?.csv_result || {};
  const ocr = extraction?.ocr_result || {};
  const delta = Math.max(0, Number(csv.revenue_raw || 0) - Number(ocr.total || 0));

  return (
    <AppShell activeMenu="Process" onNavigate={onNavigate}>
      <Topbar
        crumbs="Trang chủ / Xử lý dữ liệu / Review"
        actions={[
          { label: loading ? "Đang xử lý" : "Đã xử lý", variant: "secondary" },
          { label: "Tính thuế", variant: "primary", onClick: () => onNavigate?.("Dashboard") },
        ]}
      />

      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-slate-900 tracking-tight">Xử lý dữ liệu</h3>
          <p className="mt-1.5 text-sm text-slate-500">
            OCR và parse CSV đang trích xuất các trường quan trọng để đối soát.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-xs text-amber-700 font-medium">{loading ? "Đang xử lý" : "Đã xong"}</span>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-2xl overflow-hidden bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Dữ liệu CSV</p>
          </div>
          <div className="p-4">
            <div className="space-y-3">
              {[
                { label: "Doanh thu ban đầu", value: formatCurrency(csv.revenue_raw || 0) },
                { label: "Phí nền tảng", value: formatCurrency(csv.platform_fees || 0) },
                { label: "Hoàn tiền", value: formatCurrency(csv.refunds || 0) },
                { label: "Ngành nghề", value: getIndustryLabel(csv.industry) },
              ].map((row) => (
                <div key={row.label} className="rounded-xl bg-slate-50 px-4 py-3">
                  <p className="text-xs font-medium text-slate-500">{row.label}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{row.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Tài liệu</p>
          </div>
          <div className="p-4">
            <div
              className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed text-center"
              style={{ borderColor: "rgba(147,197,253,0.72)" }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5z" />
                </svg>
              </div>
              <p className="text-xs text-slate-500">OCR extraction</p>
              <p className="text-[11px] text-slate-400">{ocr.issue_date || "Đang chờ OCR"}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <div className="border-b border-slate-200 px-4 py-3.5">
            <p className="text-sm font-semibold text-slate-900">Trường trích xuất</p>
          </div>
          <div className="p-4 space-y-2">
            {[
              { label: "Tổng tiền", value: formatCurrency(ocr.total || 0), badge: "Review", badgeColor: "text-amber-700 bg-amber-50" },
              { label: "Ngày chứng từ", value: ocr.issue_date || "N/A", badge: "OK", badgeColor: "text-emerald-700 bg-emerald-50" },
              { label: "Mã số thuế", value: ocr.withholding_org_tax_code || "N/A", badge: "OK", badgeColor: "text-emerald-700 bg-emerald-50" },
            ].map((field) => (
              <div key={field.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                <div>
                  <p className="text-[10px] text-slate-500">{field.label}</p>
                  <p className="text-sm font-semibold text-slate-900">{field.value}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${field.badgeColor}`}>
                  {field.badge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
        <div className="border-b border-slate-200 px-4 py-3.5">
          <p className="text-sm font-semibold text-slate-900">Đối soát dữ liệu</p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-200 p-0">
          {[
            { label: "Tổng doanh thu CSV", value: formatCurrency(csv.revenue_raw || 0), color: "text-slate-900" },
            { label: "Số tiền OCR khớp", value: formatCurrency(ocr.total || 0), color: "text-slate-900" },
            { label: "Chênh lệch", value: formatCurrency(delta), color: "text-red-600" },
          ].map((metric) => (
            <div key={metric.label} className="px-6 py-5">
              <p className="text-xs text-slate-500 mb-2">{metric.label}</p>
              <p className={`font-heading text-2xl font-bold ${metric.color}`}>{metric.value}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
