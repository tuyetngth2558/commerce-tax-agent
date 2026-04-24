import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import { formatCurrency } from "../features/formatters";

export default function Frame03Process({ onNavigate, extraction, loading }) {
  const csv = extraction?.csv_result || {};
  const ocr = extraction?.ocr_result || {};
  const delta = Math.max(0, Number(csv.revenue_raw || 0) - Number(ocr.total || 0));

  return (
    <AppShell activeMenu="Process" onNavigate={onNavigate}>
      <Topbar
        crumbs="Home / Process / Review"
        actions={[
          { label: "Dang xu ly", variant: "secondary" },
          { label: loading ? "Dang doi..." : "Tinh thue", variant: "primary", onClick: () => onNavigate?.("Dashboard") },
        ]}
      />

      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Dang xu ly du lieu</h3>
          <p className="mt-1.5 text-sm text-white/45">OCR va parse CSV dang chay, cac field quan trong dang duoc trich xuat.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-xs text-amber-400 font-medium">{loading ? "Dang xu ly" : "Da xong"}</span>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="border-b border-white/5 px-4 py-3.5">
            <p className="text-sm font-semibold text-white">CSV Preview</p>
          </div>
          <div className="p-4">
            <table className="table-premium w-full">
              <thead><tr><th>Field</th><th>Gia tri</th></tr></thead>
              <tbody>
                {[
                  { f: "revenue_raw", v: formatCurrency(csv.revenue_raw || 0) },
                  { f: "platform_fees", v: formatCurrency(csv.platform_fees || 0) },
                  { f: "refunds", v: formatCurrency(csv.refunds || 0) },
                  { f: "industry", v: csv.industry || "N/A" },
                ].map((r) => (
                  <tr key={r.f}>
                    <td className="font-mono text-xs">{r.f}</td>
                    <td className="font-semibold text-white">{r.v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="border-b border-white/5 px-4 py-3.5">
            <p className="text-sm font-semibold text-white">Document Preview</p>
          </div>
          <div className="p-4">
            <div
              className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed text-center"
              style={{ borderColor: "rgba(255,255,255,0.08)" }}
            >
              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}
              >
                <svg className="h-6 w-6 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
              </div>
              <p className="text-xs text-white/40">OCR extraction</p>
              <p className="text-[11px] text-white/25">{ocr.issue_date || "Dang cho OCR"}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="border-b border-white/5 px-4 py-3.5">
            <p className="text-sm font-semibold text-white">Extracted Fields</p>
          </div>
          <div className="p-4 space-y-2">
            {[
              { label: "Tong tien", value: formatCurrency(ocr.total || 0), badge: "Review", badgeColor: "text-amber-400 bg-amber-400/10" },
              { label: "Ngay chung tu", value: ocr.issue_date || "N/A", badge: "OK", badgeColor: "text-emerald-400 bg-emerald-400/10" },
              { label: "Ma so thue", value: ocr.withholding_org_tax_code || "N/A", badge: "OK", badgeColor: "text-emerald-400 bg-emerald-400/10" },
            ].map((f) => (
              <div
                key={f.label}
                className="flex items-center justify-between rounded-xl px-3 py-2.5"
                style={{ background: "rgba(255,255,255,0.03)" }}
              >
                <div>
                  <p className="text-[10px] text-white/40">{f.label}</p>
                  <p className="text-sm font-semibold text-white">{f.value}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${f.badgeColor}`}>
                  {f.badge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Reconciliation Summary</p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-white/5 p-0">
          {[
            { label: "CSV total gross revenue", value: formatCurrency(csv.revenue_raw || 0), color: "text-white" },
            { label: "OCR matched amount", value: formatCurrency(ocr.total || 0), color: "text-white" },
            { label: "Delta", value: formatCurrency(delta), color: "text-red-400" },
          ].map((m, i) => (
            <div key={i} className="px-6 py-5">
              <p className="text-xs text-white/40 mb-2">{m.label}</p>
              <p className={`font-heading text-2xl font-bold ${m.color}`}>{m.value}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
