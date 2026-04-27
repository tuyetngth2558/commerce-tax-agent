import logo from "../../logo_scaify.png";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-20 border-t border-white/6">
      {/* Orb */}
      <div
        className="orb h-80 w-80 opacity-8 pointer-events-none"
        style={{
          bottom: "0",
          left: "50%",
          transform: "translateX(-50%)",
          background: "radial-gradient(circle, #6366f1 0%, transparent 70%)",
        }}
      />

      <div className="container-shell relative z-10 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-glow-sm">
                <img src={logo} alt="Scaify" className="h-7 w-7 object-contain" />
              </div>
              <span className="font-heading text-lg font-bold text-white">Scaify</span>
            </div>
            <p className="text-sm leading-relaxed text-ink-low max-w-xs">
              Nền tảng AI hỗ trợ kê khai, đối soát và giải thích thuế tự động cho doanh nghiệp thương mại điện tử Việt Nam.
            </p>
            <p className="mt-4 text-xs text-ink-low">
              © {year} Scaify. All rights reserved.
            </p>
          </div>

          {/* Links */}
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-medium">Sản phẩm</p>
            <ul className="space-y-3">
              {["Upload dữ liệu", "VLM Processing", "Tax Dashboard", "Explain Thuế"].map((item) => (
                <li key={item}>
                  <a href="#" className="text-sm text-ink-low hover:text-white transition-colors duration-150">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-medium">Hỗ trợ</p>
            <ul className="space-y-3">
              {["Tài liệu hướng dẫn", "API Reference", "Chính sách bảo mật", "Liên hệ"].map((item) => (
                <li key={item}>
                  <a href="#" className="text-sm text-ink-low hover:text-white transition-colors duration-150">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/6 pt-8 md:flex-row">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success animate-pulse-slow" />
            <span className="text-xs text-ink-low">Tất cả hệ thống hoạt động bình thường</span>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/8 bg-white/3 px-4 py-2">
            <span className="text-xs text-ink-low">Made with</span>
            <span className="text-brand-indigo-light text-xs">♦</span>
            <span className="text-xs text-ink-low">by Scaify Team</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
