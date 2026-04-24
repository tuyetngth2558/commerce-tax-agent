import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

/**
 * Frame 06 – Explain Tax Modal (overlay on top of blurred dashboard)
 */
export default function Frame06Explain({ onNavigate, legalBasis = [], confirmationMessage }) {
  const basis = legalBasis.length > 0 ? legalBasis : [
    "ND68/2026 Điều 3 - ngưỡng miễn thuế 500 triệu VND",
    "ND117/2025 - tỷ lệ thuế GTGT/TNCN cho nhóm goods",
    "SCAI_INDUSTRY_MAP - goods => GTGT 1%, TNCN 0.5%",
  ];

  return (
    <div className="relative">
      {/* Blurred dashboard background */}
      <div style={{ filter: "blur(4px) brightness(0.4)", pointerEvents: "none", userSelect: "none" }}>
        <AppShell activeMenu="Dashboard" onNavigate={onNavigate}>
          <Topbar crumbs="Home / Dashboard" actions={[]} />
          <div className="flex items-end justify-between gap-4">
            <div>
              <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Dashboard</h3>
              <p className="mt-1.5 text-sm text-white/45">Tổng quan doanh thu, thuế và cảnh báo.</p>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {["Doanh thu quy đổi năm", "Tổng thuế phải nộp", "Số cảnh báo"].map((k) => (
              <div key={k} className="rounded-2xl p-5 h-28" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <p className="text-xs text-white/40">{k}</p>
              </div>
            ))}
          </div>
        </AppShell>
      </div>

      {/* Modal overlay */}
      <div
        className="absolute inset-0 flex items-center justify-center p-6"
        style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(6px)" }}
      >
        <div
          className="relative w-full max-w-2xl animate-modalIn rounded-3xl overflow-hidden"
          style={{
            background: "rgba(14,14,22,0.98)",
            border: "1px solid rgba(255,255,255,0.1)",
            boxShadow: "0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.2)",
          }}
        >
          {/* Gradient top accent */}
          <div
            className="pointer-events-none absolute top-0 left-0 right-0 h-1 rounded-t-3xl"
            style={{ background: "linear-gradient(90deg, #6366f1, #8b5cf6, #ec4899)" }}
          />

          {/* Modal header */}
          <div className="flex items-center justify-between border-b border-white/8 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
                </svg>
              </div>
              <div>
                <h2 className="font-heading text-lg font-semibold text-white">Explain Tax</h2>
                <p className="text-xs text-white/35">Căn cứ pháp lý và kết luận từ Scaify AI</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate?.("Dashboard")}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/30 hover:bg-white/8 hover:text-white transition-colors"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Modal body */}
          <div className="max-h-[60vh] overflow-y-auto p-6 space-y-4">
            {/* Conclusion */}
            <div className="rounded-xl p-4" style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400 mb-2">Kết luận</p>
              <p className="text-sm text-white leading-relaxed">
                {confirmationMessage || "Doanh thu quy đổi năm đã vượt ngưỡng nên hệ thống chuyển sang tính thuế theo rule hiện hành."}
              </p>
            </div>

            {/* Why */}
            <div className="rounded-xl border border-white/6 bg-white/3 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40 mb-2">Lý do</p>
              <p className="text-sm text-white/55 leading-relaxed">
                Giải thích ngắn vì sao có alert, vì sao hệ thống cảnh báo, và dữ liệu nào đang được dùng để tính thuế.
              </p>
            </div>

            {/* Legal Basis */}
            <div className="rounded-xl border border-white/6 bg-white/3 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40 mb-3">Căn cứ pháp lý</p>
              <div className="space-y-2">
                {basis.map((b, i) => (
                  <div key={i} className="flex items-start gap-2.5 rounded-lg bg-white/3 px-3 py-2.5">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-indigo-400" />
                    <p className="text-xs font-mono text-white/55 leading-relaxed">{b}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Data Used */}
            <div className="rounded-xl border border-white/6 bg-white/3 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40 mb-3">Dữ liệu sử dụng</p>
              <div className="flex flex-wrap gap-2">
                {["Net Revenue", "Annualized Revenue", "Industry: goods", "Withholding: 0"].map((tag) => (
                  <span key={tag} className="rounded-full border border-white/8 bg-white/5 px-3 py-1 text-xs text-white/50">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Modal footer */}
          <div className="flex items-center justify-end gap-3 border-t border-white/8 px-6 py-4">
            <Button variant="ghost" onClick={() => onNavigate?.("Dashboard")}>Đóng</Button>
            <Button onClick={() => onNavigate?.("Correction")}>Sửa dữ liệu →</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
