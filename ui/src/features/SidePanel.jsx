import Button from "../components/Button";

export default function SidePanel({
  editableFields = [],
  activityLog = [],
  activeFrame,
  frameModes = [],
  onSelectFrame,
}) {
  return (
    <div className="space-y-4">
      {/* Editable Fields */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        <div className="border-b border-white/6 px-5 py-3.5">
          <p className="text-sm font-semibold text-ink-high">Trường có thể sửa</p>
          <p className="mt-0.5 text-xs text-ink-low">Từ VLM extraction</p>
        </div>
        <div className="p-4 space-y-3">
          {editableFields.length > 0 ? (
            editableFields.map((f, i) => (
              <div
                key={i}
                className="rounded-xl border border-white/6 bg-white/3 px-3 py-3"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-xs font-semibold text-ink-medium">{f.label}</p>
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-warning-text flex-shrink-0">
                    {f.source}
                  </span>
                </div>
                <p className="font-heading text-lg font-bold text-white">
                  {Number(f.currentValue).toLocaleString("vi-VN")} ₫
                </p>
                <p className="mt-0.5 text-[10px] text-ink-low font-mono truncate">{f.field}</p>
              </div>
            ))
          ) : (
            <p className="text-xs text-ink-low text-center py-4">Không có trường nào.</p>
          )}
        </div>
      </div>

      {/* Activity Log */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        <div className="border-b border-white/6 px-5 py-3.5">
          <p className="text-sm font-semibold text-ink-high">Activity Log</p>
        </div>
        <div className="p-4 space-y-2">
          {activityLog.length > 0 ? (
            activityLog.map((log, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-xl bg-white/3 px-3 py-2.5">
                <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-success animate-pulse-slow" />
                <div>
                  <p className="text-xs text-ink-medium">{log.message}</p>
                  <p className="mt-0.5 text-[10px] text-ink-low">
                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-ink-low text-center py-3">Chưa có hoạt động.</p>
          )}
        </div>
      </div>

      {/* Frame mode selector */}
      {frameModes.length > 0 && (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <div className="border-b border-white/6 px-5 py-3.5">
            <p className="text-sm font-semibold text-ink-high">Frame Navigator</p>
            <p className="mt-0.5 text-xs text-ink-low">Chọn khung wireframe</p>
          </div>
          <div className="p-3 space-y-1 max-h-64 overflow-y-auto scrollbar-hide">
            {frameModes.map((frame) => (
              <button
                key={frame.id}
                onClick={() => onSelectFrame?.(frame.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 ${
                  activeFrame === frame.id
                    ? "bg-brand-primary/15 border border-brand-primary/30 text-white"
                    : "hover:bg-white/5 text-ink-low hover:text-ink-medium"
                }`}
              >
                <span
                  className={`flex-shrink-0 rounded-lg px-1.5 py-0.5 text-[10px] font-bold ${
                    activeFrame === frame.id ? "bg-brand-primary text-white" : "bg-white/8 text-ink-low"
                  }`}
                >
                  {String(frame.id).padStart(2, "0")}
                </span>
                <span className="text-xs font-medium truncate">{frame.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
