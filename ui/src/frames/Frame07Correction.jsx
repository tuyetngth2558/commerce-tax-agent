import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";
import { useState } from "react";

/**
 * Frame 07 – Correction Drawer
 * Dashboard background + right side drawer layout
 */
export default function Frame07Correction({ onNavigate, ocrValue, formValue, onFormChange }) {
  const [localValue, setLocalValue] = useState(formValue || "18800000");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const numericOcr = 18800000;
  const numericNew = parseInt(String(localValue || "0").replace(/\D/g, ""), 10) || 0;
  const delta = numericNew - numericOcr;
  const hasChange = numericNew !== numericOcr;

  const handleRecalculate = async () => {
    setIsSubmitting(true);
    onFormChange?.(localValue);
    await new Promise((r) => setTimeout(r, 800));
    setIsSubmitting(false);
    onNavigate?.("Recalculate");
  };

  return (
    <div className="flex overflow-hidden rounded-3xl" style={{ minHeight: "calc(100vh - 140px)", border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.015)" }}>
      {/* Left: dashboard background */}
      <div className="flex-1 overflow-hidden" style={{ filter: "brightness(0.5)", pointerEvents: "none" }}>
        <div className="flex flex-col gap-4 p-5">
          <Topbar crumbs="Home / Dashboard / Correction" actions={[{ label: "Tính lại" }]} />
          <div>
            <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Dashboard background</h3>
            <p className="mt-1.5 text-sm text-white/45">Drawer mở ở bên phải để chỉnh sửa giá trị VLM.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {["Doanh thu quy đổi năm", "Tổng thuế phải nộp", "Số cảnh báo"].map((k) => (
              <div key={k} className="rounded-2xl p-5 h-28" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <p className="text-xs text-white/40 mb-3">{k}</p>
                <p className="font-heading text-2xl font-bold text-white">—</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p className="text-sm font-semibold text-white mb-2">Background preview</p>
            <p className="text-xs text-white/35">Phần nền dashboard giữ nguyên để người dùng thấy rõ ảnh hưởng sau khi sửa dữ liệu.</p>
          </div>
        </div>
      </div>

      {/* Right: Correction Drawer */}
      <aside
        className="flex flex-shrink-0 flex-col animate-drawerIn"
        style={{
          width: "440px",
          borderLeft: "1px solid rgba(255,255,255,0.09)",
          background: "rgba(12,12,20,0.98)",
        }}
      >
        {/* Gradient left border */}
        <div className="pointer-events-none absolute right-[440px] top-0 bottom-0 w-px" style={{ background: "linear-gradient(180deg, transparent, #6366f1, #8b5cf6, transparent)" }} />

        {/* Drawer header */}
        <div className="flex items-start justify-between border-b border-white/8 px-6 py-5">
          <div>
            <h2 className="font-heading text-xl font-semibold text-white">Sửa dữ liệu VLM</h2>
            <p className="mt-0.5 text-xs text-white/35">Chỉnh giá trị và tính lại ngay.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
              <span className="text-xs text-red-400 font-medium">Cần xác nhận</span>
            </div>
          </div>
        </div>

        {/* Drawer body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Current value */}
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/35 mb-2">Giá trị VLM hiện tại</p>
            <div className="flex items-center justify-between">
              <p className="font-heading text-2xl font-bold text-white">
                {numericOcr.toLocaleString("vi-VN")} ₫
              </p>
              <span className="rounded-lg bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-400">review</span>
            </div>
            <p className="mt-1 text-[11px] text-white/30">Trích xuất từ hóa đơn hình ảnh</p>
          </div>

          {/* New value form */}
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/35 mb-3">Giá trị mới</p>
            <label className="block text-xs font-medium text-white/45 mb-1.5">Tổng tiền hóa đơn (VND)</label>
            <input
              type="number"
              value={localValue}
              onChange={(e) => setLocalValue(e.target.value)}
              placeholder="Nhập số tiền mới..."
              className="input-premium"
            />
            <label className="mt-3 block text-xs font-medium text-white/45 mb-1.5">Ngày hóa đơn (tùy chọn)</label>
            <input type="date" className="input-premium" defaultValue="2026-04-02" />
          </div>

          {/* Impact preview */}
          <div
            className="rounded-xl p-4"
            style={{
              background: hasChange ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${hasChange ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.06)"}`,
            }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/35 mb-3">Xem trước tác động</p>
            {hasChange ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/40">Delta:</span>
                  <span className={`font-semibold font-mono ${delta > 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {delta > 0 ? "+" : ""}{delta.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Doanh thu mới (ước tính):</span>
                  <span className="font-semibold text-white font-mono">
                    {(143000000 + delta).toLocaleString("vi-VN")} ₫
                  </span>
                </div>
                <p className="text-xs text-white/30 leading-relaxed mt-2">
                  Sau khi cập nhật, hệ thống sẽ tự động tính lại doanh thu, thuế và cảnh báo.
                </p>
              </div>
            ) : (
              <p className="text-xs text-white/30">Nhập giá trị mới để xem tác động trước khi lưu.</p>
            )}
          </div>
        </div>

        {/* Drawer footer */}
        <div className="flex items-center justify-end gap-3 border-t border-white/8 px-6 py-4">
          <Button variant="ghost" onClick={() => onNavigate?.("Dashboard")}>Hủy</Button>
          <Button onClick={handleRecalculate} disabled={isSubmitting} className={isSubmitting ? "opacity-70" : ""}>
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Đang tính lại...
              </span>
            ) : "Tính lại →"}
          </Button>
        </div>
      </aside>
    </div>
  );
}
