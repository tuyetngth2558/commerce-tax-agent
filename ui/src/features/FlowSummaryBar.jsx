import Button from "../components/Button";

const STEPS = [
  { id: "Upload", label: "Upload", icon: "↑", desc: "CSV + Hóa đơn" },
  { id: "Process", label: "Process", icon: "⚙", desc: "VLM + Đối soát" },
  { id: "Dashboard", label: "Dashboard", icon: "◈", desc: "KPI & Cảnh báo" },
  { id: "Explain", label: "Explain", icon: "?", desc: "Giải thích pháp lý" },
  { id: "Correction", label: "Correction", icon: "✎", desc: "Sửa dữ liệu" },
  { id: "Recalculate", label: "Recalculate", icon: "↻", desc: "Tính lại" },
];

const stepOrder = STEPS.map((s) => s.id);

function getStepState(stepId, activeView) {
  const active = stepOrder.indexOf(activeView);
  const idx = stepOrder.indexOf(stepId);
  if (idx < active) return "done";
  if (idx === active) return "active";
  return "pending";
}

export default function FlowSummaryBar({ activeView, dashboardData, onNavigate }) {
  return (
    <div
      className="mb-6 rounded-2xl p-4 animate-fade-in"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {/* Flow steps */}
      <div className="relative flex items-center justify-between gap-1 overflow-x-auto scrollbar-hide pb-1">
        {STEPS.map((step, i) => {
          const state = getStepState(step.id, activeView);
          return (
            <button
              key={step.id}
              onClick={() => onNavigate?.(step.id)}
              className="group relative flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-xl px-3 py-3 transition-all duration-200 hover:bg-white/5"
            >
              {/* Step icon */}
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold transition-all duration-200 ${
                  state === "active"
                    ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-glow-sm"
                    : state === "done"
                    ? "bg-success/20 text-success-text"
                    : "bg-white/5 text-ink-low group-hover:bg-white/10 group-hover:text-ink-medium"
                }`}
              >
                {state === "done" ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                ) : (
                  step.icon
                )}
              </div>

              {/* Label */}
              <span
                className={`text-[11px] font-semibold transition-colors ${
                  state === "active"
                    ? "text-brand-indigo-light"
                    : state === "done"
                    ? "text-success-text"
                    : "text-ink-low"
                }`}
              >
                {step.label}
              </span>

              {/* Connector line */}
              {i < STEPS.length - 1 && (
                <div
                  className="absolute right-0 top-1/2 h-px w-full -translate-y-2/3"
                  style={{
                    background:
                      state === "done"
                        ? "rgba(34,197,94,0.4)"
                        : state === "active"
                        ? "linear-gradient(to right, rgba(99,102,241,0.6), rgba(255,255,255,0.08))"
                        : "rgba(255,255,255,0.06)",
                    left: "50%",
                    width: "calc(100% - 2rem)",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active step summary */}
      {activeView && (
        <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-brand-primary animate-pulse" />
            <span className="text-xs text-ink-medium">
              Đang xem:{" "}
              <span className="font-semibold text-white">{activeView}</span>
            </span>
            {dashboardData && activeView === "Dashboard" && (
              <span className="ml-2 hidden text-xs text-ink-low sm:block">
                · Revenue: {dashboardData.revenue} · Tax: {dashboardData.tax}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {dashboardData?.alerts > 0 && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-warning-text">
                {dashboardData.alerts} cảnh báo
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
