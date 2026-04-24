import logo from "../../logo_scaify.png";
import Button from "./Button";
import { useState, useEffect } from "react";

const links = [
  { name: "Upload", roles: ["viewer", "analyst", "manager", "admin"], icon: "↑" },
  { name: "Process", roles: ["analyst", "manager", "admin"], icon: "⚙" },
  { name: "Dashboard", roles: ["viewer", "analyst", "manager", "admin"], icon: "◈" },
  { name: "Explain", roles: ["analyst", "manager", "admin"], icon: "?" },
  { name: "Correction", roles: ["analyst", "manager", "admin"], icon: "✎" },
  { name: "Recalculate", roles: ["manager", "admin"], icon: "↻" },
];

export default function Header({ activeView, onNavigate, onStartDemo, auth }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const visibleLinks = links.filter((l) => auth?.hasRoleAccess?.(l.roles));

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-neutral-950/80 backdrop-blur-xl border-b border-white/6 shadow-nav"
          : "bg-transparent border-b border-transparent"
      }`}
      style={{ height: "var(--nav-height, 72px)" }}
    >
      <div className="container-shell flex h-full items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden bg-brand-gradient shadow-glow-sm">
            <img
              src={logo}
              alt="Scaify"
              className="h-8 w-8 object-contain"
            />
          </div>
          <div>
            <span className="block font-heading text-[17px] font-bold tracking-tight text-white">
              Scaify
            </span>
            <span className="block text-[10px] tracking-widest text-ink-low uppercase">
              Tax AI
            </span>
          </div>
        </div>

        {/* Nav Links – desktop */}
        <nav className="hidden items-center gap-1 lg:flex">
          {visibleLinks.map((link) => (
            <button
              key={link.name}
              onClick={() => onNavigate?.(link.name)}
              className={`nav-link ${activeView === link.name ? "active" : ""}`}
            >
              {link.name}
            </button>
          ))}
        </nav>

        {/* Right actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {auth?.session?.user?.email && (
            <div className="flex items-center gap-2 rounded-full border border-white/8 bg-white/4 px-3 py-1.5">
              <span className="h-2 w-2 rounded-full bg-success animate-pulse-slow" />
              <span className="text-xs text-ink-medium">
                {auth.session.user.email.split("@")[0]}
              </span>
              <span className="rounded-full bg-brand-primary/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-brand-indigo-light">
                {auth.role}
              </span>
            </div>
          )}

          <Button size="sm" onClick={onStartDemo} variant="outline">
            Demo
          </Button>
          <Button size="sm" variant="secondary" onClick={auth?.logout}>
            Đăng xuất
          </Button>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="flex h-9 w-9 flex-col items-center justify-center gap-1.5 rounded-lg border border-white/8 bg-white/4 lg:hidden"
          aria-label="Toggle menu"
        >
          <span
            className={`block h-0.5 w-5 bg-white/70 transition-all duration-200 ${mobileOpen ? "translate-y-2 rotate-45" : ""}`}
          />
          <span
            className={`block h-0.5 w-5 bg-white/70 transition-all duration-200 ${mobileOpen ? "opacity-0" : ""}`}
          />
          <span
            className={`block h-0.5 w-5 bg-white/70 transition-all duration-200 ${mobileOpen ? "-translate-y-2 -rotate-45" : ""}`}
          />
        </button>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="animate-slideDown border-t border-white/6 bg-neutral-950/95 backdrop-blur-xl lg:hidden">
          <div className="container-shell py-4 space-y-1">
            {visibleLinks.map((link) => (
              <button
                key={link.name}
                onClick={() => { onNavigate?.(link.name); setMobileOpen(false); }}
                className={`nav-link w-full text-left ${activeView === link.name ? "active" : ""}`}
              >
                {link.name}
              </button>
            ))}
            <div className="pt-3 flex items-center gap-2 border-t border-white/6 mt-3">
              <Button size="sm" onClick={onStartDemo} className="flex-1">Demo</Button>
              <Button size="sm" variant="secondary" onClick={auth?.logout} className="flex-1">Đăng xuất</Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
