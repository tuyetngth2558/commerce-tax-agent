import Button from "./Button";
import { useEffect, useRef } from "react";

// Animated counter hook
function useCountUp(target, duration = 1200) {
  const ref = useRef(null);
  useEffect(() => {
    let start = 0;
    const num = parseInt(String(target).replace(/\D/g, ""), 10);
    if (isNaN(num) || !ref.current) return;
    const step = Math.ceil(num / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= num) {
        start = num;
        clearInterval(timer);
      }
      if (ref.current) {
        ref.current.textContent = start.toLocaleString("vi-VN");
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return ref;
}

const stats = [
  { value: 2800, suffix: "+", label: "Hóa đơn đã xử lý" },
  { value: 98, suffix: "%", label: "Độ chính xác VLM" },
  { value: 120, suffix: "+", label: "Doanh nghiệp tin dùng" },
];

function StatItem({ value, suffix, label }) {
  const ref = useCountUp(value);
  return (
    <div className="text-center">
      <div className="font-heading text-3xl font-bold text-white">
        <span ref={ref}>{value}</span>
        <span className="gradient-text-brand">{suffix}</span>
      </div>
      <p className="mt-1 text-xs text-ink-low">{label}</p>
    </div>
  );
}

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Ambient gradient orbs */}
      <div
        className="orb h-[600px] w-[600px] opacity-20"
        style={{
          top: "-200px",
          left: "-100px",
          background: "radial-gradient(circle, #6366f1 0%, transparent 70%)",
        }}
      />
      <div
        className="orb h-[500px] w-[500px] opacity-15"
        style={{
          top: "-100px",
          right: "-100px",
          background: "radial-gradient(circle, #8b5cf6 0%, transparent 70%)",
        }}
      />
      <div
        className="orb h-[400px] w-[400px] opacity-10"
        style={{
          bottom: "0",
          left: "40%",
          background: "radial-gradient(circle, #ec4899 0%, transparent 70%)",
        }}
      />

      <div className="container-shell relative z-10 py-20 md:py-28">
        <div className="mx-auto max-w-5xl text-center">
          {/* Badge */}
          <div className="animate-fade-in mb-6 inline-flex items-center gap-2 rounded-full border border-brand-primary/30 bg-brand-primary/10 px-4 py-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-primary animate-pulse" />
            <span className="text-xs font-semibold text-brand-indigo-light tracking-wider uppercase">
              AI-Powered Tax Workflow
            </span>
          </div>

          {/* Headline */}
          <h1
            className="animate-slide-up font-heading text-4xl font-bold leading-tight tracking-tight text-white md:text-6xl lg:text-7xl"
            style={{ animationDelay: "80ms" }}
          >
            Tự động hoá{" "}
            <span className="gradient-text-brand">kê khai thuế</span>
            <br className="hidden md:block" />
            {" "}thông minh với AI
          </h1>

          {/* Subtitle */}
          <p
            className="animate-slide-up mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-medium md:text-lg"
            style={{ animationDelay: "160ms" }}
          >
            Scaify kết hợp OCR, VLM và AI để tự động xử lý dữ liệu settlement, đối soát hóa đơn,
            giải thích luật thuế và tính lại ngay lập tức — mọi thứ trong một giao diện thống nhất.
          </p>

          {/* CTA buttons */}
          <div
            className="animate-slide-up mt-10 flex flex-wrap items-center justify-center gap-4"
            style={{ animationDelay: "240ms" }}
          >
            <Button size="lg">
              Bắt đầu ngay
            </Button>
            <Button size="lg" variant="secondary">
              Xem demo →
            </Button>
          </div>

          {/* Stats */}
          <div
            className="animate-slide-up mt-16 grid grid-cols-3 divide-x divide-white/8 rounded-2xl border border-white/6 bg-white/3"
            style={{ backdropFilter: "blur(12px)", animationDelay: "360ms" }}
          >
            {stats.map((s, i) => (
              <div key={i} className="px-8 py-6">
                <StatItem {...s} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-32"
        style={{
          background: "linear-gradient(to bottom, transparent, #0A0A0F)",
        }}
      />
    </section>
  );
}
