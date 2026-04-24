import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";

/**
 * Frame 03 – Processing / VLM Review
 * CSV preview + VLM extraction + Reconciliation grid (3 columns)
 */
export default function Frame03Process({ onNavigate }) {
  return (
    <AppShell activeMenu="Process" onNavigate={onNavigate}>
      <Topbar
        crumbs="Home / Process / Review"
        actions={[
          { label: "Dừng xử lý", variant: "secondary" },
          { label: "Tính thuế", variant: "primary", onClick: () => onNavigate?.("Dashboard") },
        ]}
      />

      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Đang xử lý dữ liệu</h3>
          <p className="mt-1.5 text-sm text-white/45">VLM và parse CSV đang chạy, các field quan trọng đang được trích xuất.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-xs text-amber-400 font-medium">VLM + Parse CSV</span>
        </div>
      </div>

      {/* 3-column grid */}
      <div className="grid gap-4 xl:grid-cols-3">
        {/* CSV Preview */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="border-b border-white/5 px-4 py-3.5">
            <p className="text-sm font-semibold text-white">CSV Preview</p>
          </div>
          <div className="p-4">
            <table className="table-premium w-full">
              <thead><tr><th>Field</th><th>Giá trị</th></tr></thead>
              <tbody>
                {[
                  { f: "revenue_raw", v: "150.000.000" },
                  { f: "platform_fees", v: "5.000.000" },
                  { f: "refunds", v: "2.000.000" },
                  { f: "industry", v: "goods" },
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

        {/* Document Preview */}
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
              <p className="text-xs text-white/40">Ảnh / PDF chứng từ</p>
              <p className="text-[11px] text-white/25">Thumbnail phía dưới, preview chính ở giữa.</p>
            </div>
          </div>
        </div>

        {/* Extracted Fields */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="border-b border-white/5 px-4 py-3.5">
            <p className="text-sm font-semibold text-white">Extracted Fields</p>
          </div>
          <div className="p-4 space-y-2">
            {[
              { label: "Tổng tiền", value: "18.800.000", badge: "Cần xác nhận", badgeColor: "text-amber-400 bg-amber-400/10" },
              { label: "Ngày chứng từ", value: "2026-04-02", badge: "OK", badgeColor: "text-emerald-400 bg-emerald-400/10" },
              { label: "Mã số thuế", value: "0312345678", badge: "OK", badgeColor: "text-emerald-400 bg-emerald-400/10" },
              { label: "Extraction quality", value: "review", badge: "Needs confirmation", badgeColor: "text-amber-400 bg-amber-400/10", highlight: true },
            ].map((f) => (
              <div
                key={f.label}
                className="flex items-center justify-between rounded-xl px-3 py-2.5"
                style={{
                  background: f.highlight ? "rgba(234,179,8,0.06)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${f.highlight ? "rgba(234,179,8,0.15)" : "transparent"}`,
                }}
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

      {/* Reconciliation Summary */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Reconciliation Summary</p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-white/5 p-0">
          {[
            { label: "CSV total net revenue", value: "143.000.000", color: "text-white" },
            { label: "VLM matched amount", value: "18.800.000", color: "text-white" },
            { label: "Delta", value: "6.200.000", color: "text-red-400" },
          ].map((m, i) => (
            <div key={i} className="px-6 py-5">
              <p className="text-xs text-white/40 mb-2">{m.label}</p>
              <p className={`font-heading text-2xl font-bold ${m.color}`}>{m.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Process Timeline */}
      <div className="rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-4 py-3.5">
          <p className="text-sm font-semibold text-white">Process Timeline</p>
        </div>
        <div className="flex items-center gap-2 p-4">
          {["Upload", "VLM", "Tính thuế"].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                <span className="text-xs text-indigo-300 font-medium">{step}</span>
              </div>
              {i < 2 && <span className="text-white/20 text-xs">→</span>}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
