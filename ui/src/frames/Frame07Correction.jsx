import { useEffect, useState } from "react";
import Topbar from "../components/Topbar";
import Button from "../components/Button";
import { parseVnd } from "../features/formatters";

/**
 * Frame 07 - Correction Drawer
 * Dashboard background + right side drawer layout
 */
export default function Frame07Correction({
  onNavigate,
  ocrValue,
  formValue,
  issueDate,
  onFormChange,
  onIssueDateChange,
  onRecalculate,
}) {
  const [localValue, setLocalValue] = useState(formValue || "18800000");
  const [localIssueDate, setLocalIssueDate] = useState(issueDate || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setLocalValue(formValue || "0");
  }, [formValue]);

  useEffect(() => {
    setLocalIssueDate(issueDate || "");
  }, [issueDate]);

  const numericOcr = parseVnd(ocrValue || "0");
  const numericNew = parseInt(String(localValue || "0").replace(/\D/g, ""), 10) || 0;
  const delta = numericNew - numericOcr;
  const hasChange = numericNew !== numericOcr;

  const handleRecalculate = async () => {
    setIsSubmitting(true);
    onFormChange?.(localValue);
    onIssueDateChange?.(localIssueDate);
    await onRecalculate?.();
    setIsSubmitting(false);
  };

  return (
    <div
      className="flex overflow-hidden rounded-3xl"
      style={{
        minHeight: "calc(100vh - 140px)",
        border: "1px solid rgba(255,255,255,0.07)",
        background: "rgba(255,255,255,0.015)",
      }}
    >
      <div className="flex-1 overflow-hidden" style={{ filter: "brightness(0.5)", pointerEvents: "none" }}>
        <div className="flex flex-col gap-4 p-5">
          <Topbar crumbs="Home / Dashboard / Correction" actions={[{ label: "Tinh lai" }]} />
          <div>
            <h3 className="font-heading text-2xl font-bold tracking-tight text-white">Dashboard background</h3>
            <p className="mt-1.5 text-sm text-white/45">Drawer mo ben phai de chinh sua gia tri VLM.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {["Doanh thu quy doi nam", "Tong thue phai nop", "So canh bao"].map((label) => (
              <div
                key={label}
                className="h-28 rounded-2xl p-5"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                <p className="mb-3 text-xs text-white/40">{label}</p>
                <p className="font-heading text-2xl font-bold text-white">-</p>
              </div>
            ))}
          </div>
          <div
            className="rounded-2xl p-5"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <p className="mb-2 text-sm font-semibold text-white">Background preview</p>
            <p className="text-xs text-white/35">
              Phan nen dashboard giu nguyen de nguoi dung thay ro anh huong sau khi sua du lieu.
            </p>
          </div>
        </div>
      </div>

      <aside
        className="flex flex-shrink-0 flex-col animate-drawerIn"
        style={{
          width: "440px",
          borderLeft: "1px solid rgba(255,255,255,0.09)",
          background: "rgba(12,12,20,0.98)",
        }}
      >
        <div
          className="pointer-events-none absolute right-[440px] top-0 bottom-0 w-px"
          style={{ background: "linear-gradient(180deg, transparent, #6366f1, #8b5cf6, transparent)" }}
        />

        <div className="flex items-start justify-between border-b border-white/8 px-6 py-5">
          <div>
            <h2 className="font-heading text-xl font-semibold text-white">Sua du lieu VLM</h2>
            <p className="mt-0.5 text-xs text-white/35">Chinh gia tri va tinh lai ngay.</p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
            <span className="text-xs font-medium text-red-400">Can xac nhan</span>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/35">
              Gia tri VLM hien tai
            </p>
            <div className="flex items-center justify-between">
              <p className="font-heading text-2xl font-bold text-white">
                {numericOcr.toLocaleString("vi-VN")} ₫
              </p>
              <span className="rounded-lg bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-400">
                review
              </span>
            </div>
            <p className="mt-1 text-[11px] text-white/30">Trich xuat tu hoa don hinh anh</p>
          </div>

          <div className="rounded-xl border border-white/6 bg-white/3 p-4">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-white/35">Gia tri moi</p>
            <label className="mb-1.5 block text-xs font-medium text-white/45">Tong tien hoa don (VND)</label>
            <input
              type="number"
              value={localValue}
              onChange={(e) => setLocalValue(e.target.value)}
              placeholder="Nhap so tien moi..."
              className="input-premium"
            />
            <label className="mt-3 mb-1.5 block text-xs font-medium text-white/45">Ngay hoa don (tuy chon)</label>
            <input
              type="date"
              value={localIssueDate}
              onChange={(e) => setLocalIssueDate(e.target.value)}
              className="input-premium"
            />
          </div>

          <div
            className="rounded-xl p-4"
            style={{
              background: hasChange ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${hasChange ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.06)"}`,
            }}
          >
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-white/35">
              Xem truoc tac dong
            </p>
            {hasChange ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/40">Delta:</span>
                  <span className={`font-mono font-semibold ${delta > 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {delta > 0 ? "+" : ""}
                    {delta.toLocaleString("vi-VN")} ₫
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Doanh thu moi (uoc tinh):</span>
                  <span className="font-mono font-semibold text-white">
                    {(143000000 + delta).toLocaleString("vi-VN")} ₫
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/30">
                  Sau khi cap nhat, he thong se tu dong tinh lai doanh thu, thue va canh bao.
                </p>
              </div>
            ) : (
              <p className="text-xs text-white/30">Nhap gia tri moi de xem tac dong truoc khi luu.</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-white/8 px-6 py-4">
          <Button variant="ghost" onClick={() => onNavigate?.("Dashboard")}>Huy</Button>
          <Button onClick={handleRecalculate} disabled={isSubmitting} className={isSubmitting ? "opacity-70" : ""}>
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Dang tinh lai...
              </span>
            ) : "Tinh lai ->"}
          </Button>
        </div>
      </aside>
    </div>
  );
}
