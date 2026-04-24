import Button from "../components/Button";
import Card from "../components/Card";

export default function ExplainModal({ onClose, onOpenCorrection, legalBasis = [], confirmationMessage }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl animate-modalIn"
        style={{
          background: "rgba(20,20,30,0.95)",
          border: "1px solid rgba(255,255,255,0.1)",
          boxShadow: "0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.2)",
        }}
      >
        {/* Glow accent at top */}
        <div
          className="pointer-events-none absolute top-0 left-0 right-0 h-1 rounded-t-3xl"
          style={{ background: "linear-gradient(90deg, #6366f1, #8b5cf6, #ec4899)" }}
        />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-brand-indigo-light">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
              </svg>
            </div>
            <div>
              <h2 className="font-heading text-lg font-semibold text-white">Giải thích Thuế (Explain Tax)</h2>
              <p className="text-xs text-ink-low">Căn cứ pháp lý và kết luận tự động từ Scaify AI</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-low hover:bg-white/8 hover:text-white transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Conclusion */}
          <div
            className="rounded-xl p-4"
            style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}
          >
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-brand-indigo-light">Kết luận</p>
            <p className="text-sm text-white leading-relaxed">
              {confirmationMessage ||
                "Doanh thu quy đổi năm đã vượt ngưỡng quy định. Hệ thống chuyển sang tính thuế theo rule hiện hành (ND68/2026 và ND117/2025)."}
            </p>
          </div>

          {/* Why */}
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-medium">Lý do cảnh báo</p>
            <p className="text-sm text-ink-medium leading-relaxed">
              Số tiền trên hóa đơn và dữ liệu CSV đang lệch nhau. Hệ thống phát hiện delta vượt ngưỡng 5.000.000 VND
              nên yêu cầu người dùng xác nhận trước khi chốt tờ khai.
            </p>
          </div>

          {/* Legal Basis */}
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-medium">Căn cứ pháp lý</p>
            <div className="space-y-2">
              {legalBasis.length > 0
                ? legalBasis.map((basis, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 rounded-lg bg-white/3 px-3 py-2.5"
                    >
                      <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-indigo-light" />
                      <p className="text-xs leading-relaxed text-ink-medium font-mono">{basis}</p>
                    </div>
                  ))
                : (
                  <p className="text-xs text-ink-low italic">Không có căn cứ pháp lý được liệt kê.</p>
                )}
            </div>
          </div>

          {/* Data Used */}
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-medium">Dữ liệu được sử dụng</p>
            <div className="flex flex-wrap gap-2">
              {["Net Revenue", "Annualized Revenue", "Industry: goods", "Withholding: 0"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/8 bg-white/5 px-3 py-1 text-xs text-ink-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-3 border-t border-white/8 px-6 py-4">
          <Button variant="ghost" onClick={onClose}>Đóng</Button>
          <Button onClick={onOpenCorrection}>Sửa dữ liệu →</Button>
        </div>
      </div>
    </div>
  );
}
