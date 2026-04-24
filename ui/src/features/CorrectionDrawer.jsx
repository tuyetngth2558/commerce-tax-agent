import Button from "../components/Button";
import { useState } from "react";
import { formatCurrency } from "./formatters";

export default function CorrectionDrawer({ ocrValue, formValue, onFormChange, onClose, onRecalculate }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRecalculate = async () => {
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 800));
    setIsSubmitting(false);
    onRecalculate?.();
  };

  const numericForm = parseInt(String(formValue || "0").replace(/\D/g, ""), 10) || 0;
  const numericOcr = parseInt(String(ocrValue || "0").replace(/\D/g, ""), 10) || 0;
  const delta = numericForm - numericOcr;
  const hasChange = numericForm !== numericOcr;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className="fixed right-0 top-0 bottom-0 z-50 flex flex-col w-full max-w-md animate-drawerIn"
        style={{
          background: "rgba(14,14,22,0.98)",
          borderLeft: "1px solid rgba(255,255,255,0.09)",
          boxShadow: "-24px 0 80px rgba(0,0,0,0.5)",
        }}
      >
        {/* Gradient accent left border */}
        <div
          className="pointer-events-none absolute left-0 top-0 bottom-0 w-px"
          style={{ background: "linear-gradient(180deg, transparent, #6366f1, #8b5cf6, transparent)" }}
        />

        {/* Drawer header */}
        <div className="flex items-center justify-between border-b border-white/8 px-6 py-5">
          <div>
            <h2 className="font-heading text-xl font-semibold text-white">Sửa dữ liệu VLM</h2>
            <p className="mt-0.5 text-xs text-ink-low">Chỉnh sửa và tính lại ngay lập tức</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="status-dot bg-amber-500/15 text-warning-text text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-warning-text/80 animate-pulse" />
              Cần xác nhận
            </span>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-low hover:bg-white/8 hover:text-white transition-colors ml-2"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Drawer body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Current value */}
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-low mb-2">Giá trị VLM hiện tại</p>
            <div className="flex items-center justify-between">
              <p className="font-heading text-2xl font-bold text-white">
                {formatCurrency(numericOcr)}
              </p>
              <span className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-warning-text">
                review
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-low">Trích xuất từ hóa đơn hình ảnh</p>
          </div>

          {/* Edit form */}
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-low mb-3">Giá trị mới</p>

            <label className="block text-xs font-medium text-ink-medium mb-1.5">
              Tổng tiền hóa đơn (VND)
            </label>
            <input
              type="number"
              value={formValue || ""}
              onChange={(e) => onFormChange?.(e.target.value)}
              placeholder="Nhập số tiền mới..."
              className="input-premium"
            />

            <label className="mt-3 block text-xs font-medium text-ink-medium mb-1.5">
              Ngày hóa đơn (tùy chọn)
            </label>
            <input
              type="date"
              className="input-premium"
              defaultValue="2026-04-02"
            />
          </div>

          {/* Impact preview */}
          <div
            className="rounded-xl p-4"
            style={{
              background: hasChange ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${hasChange ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.06)"}`,
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-low mb-3">
              Xem trước tác động
            </p>

            {hasChange ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-low">Delta:</span>
                  <span className={`font-semibold font-mono ${delta > 0 ? "text-success-text" : "text-danger-text"}`}>
                    {delta > 0 ? "+" : ""}{formatCurrency(delta)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-low">Doanh thu mới (ước tính):</span>
                  <span className="font-semibold text-white font-mono">
                    {formatCurrency(143000000 + delta)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-ink-low leading-relaxed">
                  Sau khi cập nhật, hệ thống sẽ tự động tính lại doanh thu, thuế GTGT, thuế TNCN và cảnh báo.
                </p>
              </div>
            ) : (
              <p className="text-xs text-ink-low">Nhập giá trị mới để xem tác động trước khi lưu.</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-white/8 px-6 py-4">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button
            onClick={handleRecalculate}
            disabled={isSubmitting}
            className={isSubmitting ? "opacity-70" : ""}
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Đang tính lại...
              </span>
            ) : (
              "Tính lại →"
            )}
          </Button>
        </div>
      </aside>
    </>
  );
}
