import Card from "../components/Card";
import { useEffect, useRef } from "react";

function useCountUp(rawValue, duration = 900) {
  const ref = useRef(null);
  useEffect(() => {
    const num = parseInt(String(rawValue || "0").replace(/\./g, "").replace(/,/g, ""), 10);
    if (isNaN(num) || !ref.current) {
      if (ref.current) ref.current.textContent = rawValue;
      return;
    }
    let start = 0;
    const step = Math.ceil(num / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= num) { start = num; clearInterval(timer); }
      if (ref.current) ref.current.textContent = start.toLocaleString("vi-VN");
    }, 16);
    return () => clearInterval(timer);
  }, [rawValue, duration]);
  return ref;
}

const kpiConfig = [
  {
    key: "revenue",
    title: "Doanh thu quy đổi năm",
    meta: "Theo kỳ 2026-04 · nhóm ngành goods",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
      </svg>
    ),
    color: "from-indigo-500/20 to-violet-500/20",
    accent: "#818cf8",
    bar: 28,
    barColor: "from-indigo-400 to-violet-500",
  },
  {
    key: "tax",
    title: "Tổng thuế tạm tính",
    meta: "GTGT 1% + TNCN 0.5% · preview MVP",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
    ),
    color: "from-emerald-500/20 to-teal-500/20",
    accent: "#34d399",
    bar: 12,
    barColor: "from-emerald-400 to-teal-500",
  },
  {
    key: "alerts",
    title: "Số cảnh báo",
    meta: "Đối soát + ngưỡng doanh thu đang theo dõi",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
      </svg>
    ),
    color: "from-amber-500/20 to-orange-500/20",
    accent: "#fbbf24",
    numAlert: true,
    bar: 60,
    barColor: "from-amber-400 to-orange-500",
  },
];

function KpiCard({ config, value, index }) {
  const numRef = useCountUp(
    typeof value === "number" ? value : parseInt(String(value || "0").replace(/\D/g, ""), 10)
  );

  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 animate-slide-up`}
      style={{
        animationDelay: `${index * 100}ms`,
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        transition: "all 0.3s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-3px)";
        e.currentTarget.style.borderColor = config.accent + "50";
        e.currentTarget.style.boxShadow = `0 16px 40px rgba(0,0,0,0.3), 0 0 0 1px ${config.accent}30`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      {/* Gradient background glow */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${config.color} opacity-50 pointer-events-none`}
      />

      {/* Content */}
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ background: config.accent + "20", color: config.accent }}
          >
            {config.icon}
          </div>
          {config.numAlert && (
            <span
              className="rounded-full px-2 py-0.5 text-xs font-bold"
              style={{ background: config.accent + "20", color: config.accent }}
            >
              Active
            </span>
          )}
        </div>

        <p className="text-xs font-medium text-ink-low mb-2">{config.title}</p>

        <p className="font-heading text-3xl font-bold text-white" ref={numRef}>
          {value}
        </p>

        {/* Progress bar */}
        <div className="mt-4 progress-bar">
          <div
            className={`progress-bar-fill bg-gradient-to-r ${config.barColor}`}
            style={{ width: `${config.bar}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-ink-low">{config.meta}</p>
      </div>
    </div>
  );
}

export default function KpiGrid({ dashboardData }) {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      {kpiConfig.map((config, i) => (
        <KpiCard
          key={config.key}
          config={config}
          value={dashboardData[config.key]}
          index={i}
        />
      ))}
    </section>
  );
}
