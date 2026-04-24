import logo from "../../logo_scaify.png";
import Button from "./Button";
import { useEffect, useState } from "react";
import { MENU_ITEMS } from "./Sidebar";

const logoutIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6A2.25 2.25 0 005.25 5.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m-6-3h11.25m0 0l-3-3m3 3l-3 3"
    />
  </svg>
);

const links = [
  { name: "Upload", roles: ["viewer", "analyst", "manager", "admin"], icon: "up" },
  { name: "Process", roles: ["analyst", "manager", "admin"], icon: "process" },
  { name: "Dashboard", roles: ["viewer", "analyst", "manager", "admin"], icon: "dashboard" },
  { name: "Explain", roles: ["analyst", "manager", "admin"], icon: "explain" },
  { name: "Correction", roles: ["analyst", "manager", "admin"], icon: "edit" },
  { name: "Recalculate", roles: ["manager", "admin"], icon: "refresh" },
];

export default function Header({
  activeView,
  onNavigate,
  onStartDemo,
  auth,
  compactNavVisible = false,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleHeaderMenuNavigate = (target) => {
    onNavigate?.(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
          ? "border-b border-white/6 bg-neutral-950/80 backdrop-blur-xl shadow-nav"
          : "border-b border-transparent bg-transparent"
      }`}
      style={{ height: "var(--nav-height, 72px)" }}
    >
      <div className="container-shell flex h-full items-center justify-between gap-4">
        <div className="flex shrink-0 items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-brand-gradient shadow-glow-sm">
            <img src={logo} alt="Scaify" className="h-8 w-8 object-contain" />
          </div>
          <div>
            <span className="block font-heading text-[17px] font-bold tracking-tight text-white">
              Scaify
            </span>
            <span className="block text-[10px] uppercase tracking-widest text-ink-low">
              Tax AI
            </span>
          </div>
        </div>

        {compactNavVisible && (
          <div className="hidden flex-1 items-center justify-center px-4 lg:flex">
            <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-neutral-950/85 px-2 py-2 shadow-2xl backdrop-blur-xl">
              {MENU_ITEMS.map((item) => {
                const isActive = activeView === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleHeaderMenuNavigate(item.id)}
                    className={`sidebar-item group relative h-11 w-11 justify-center px-0 ${isActive ? "active" : ""}`}
                    title={item.label}
                  >
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center text-white/75">
                      {item.icon}
                    </span>
                    <span className="sr-only">{item.label}</span>
                    <span className="pointer-events-none absolute left-1/2 top-[calc(100%+10px)] hidden -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-xl border border-white/10 bg-neutral-950/95 px-3 py-2 text-sm text-white opacity-0 shadow-2xl transition-all duration-200 lg:block lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="hidden items-center gap-3 lg:flex">
          <Button size="sm" onClick={onStartDemo} variant="outline">
            Demo
          </Button>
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

          <Button size="sm" variant="secondary" onClick={auth?.logout} icon={logoutIcon}>
            {"\u0110\u0103ng xu\u1ea5t"}
          </Button>
        </div>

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

      {mobileOpen && (
        <div className="animate-slideDown border-t border-white/6 bg-neutral-950/95 backdrop-blur-xl lg:hidden">
          <div className="container-shell space-y-1 py-4">
            {visibleLinks.map((link) => (
              <button
                key={link.name}
                onClick={() => {
                  onNavigate?.(link.name);
                  setMobileOpen(false);
                }}
                className={`nav-link w-full text-left ${activeView === link.name ? "active" : ""}`}
              >
                {link.name}
              </button>
            ))}
            <div className="mt-3 flex items-center gap-2 border-t border-white/6 pt-3">
              <Button size="sm" onClick={onStartDemo} className="flex-1">
                Demo
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={auth?.logout}
                className="flex-1"
                icon={logoutIcon}
              >
                {"\u0110\u0103ng xu\u1ea5t"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
