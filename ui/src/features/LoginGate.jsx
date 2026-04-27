import { useState } from "react";
import Button from "../components/Button";
import logo from "../../logo_scaify.png";

export default function LoginGate({ onLogin, loading }) {
  const [email, setEmail] = useState("admin@scaify.vn");
  const [password, setPassword] = useState("123456");
  const [error, setError] = useState("");
  const [localLoading, setLocalLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLocalLoading(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err?.message || "Đăng nhập thất bại.");
    } finally {
      setLocalLoading(false);
    }
  };

  const isLoading = loading || localLoading;

  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center p-4">
      {/* Background */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #0A0A0F 0%, #111118 60%, #1a1030 100%)" }} />

      {/* Ambient orbs */}
      <div className="orb h-96 w-96 opacity-25" style={{ top: "-80px", left: "-80px", background: "radial-gradient(circle, #6366f1 0%, transparent 70%)" }} />
      <div className="orb h-80 w-80 opacity-20" style={{ bottom: "0", right: "-60px", background: "radial-gradient(circle, #8b5cf6 0%, transparent 70%)" }} />
      <div className="orb h-60 w-60 opacity-15" style={{ bottom: "20%", left: "20%", background: "radial-gradient(circle, #ec4899 0%, transparent 70%)" }} />

      <div className="relative z-10 w-full max-w-md animate-scaleIn">
        {/* Logo area */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
            <img src={logo} alt="Scaify" className="h-10 w-10 object-contain" />
          </div>
          <div className="text-center">
            <h1 className="font-heading text-2xl font-bold text-white tracking-tight">Scaify</h1>
            <p className="text-xs uppercase tracking-widest text-ink-low mt-1">Tax AI Platform</p>
          </div>
        </div>

        {/* Login card */}
        <div
          className="rounded-3xl p-8"
          style={{
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(255,255,255,0.1)",
            boxShadow: "0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          <div className="mb-6">
            <h2 className="font-heading text-xl font-semibold text-white">Đăng nhập</h2>
            <p className="mt-1.5 text-sm text-ink-medium">
              Nhập thông tin để truy cập hệ thống quản lý thuế.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-medium">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@scaify.vn"
                className="input-premium"
                autoComplete="username"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-medium">Mật khẩu</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="input-premium"
                autoComplete="current-password"
                required
              />
            </div>

            {/* Demo hint */}
            <div className="flex items-start gap-2 rounded-xl border border-brand-primary/20 bg-brand-primary/8 px-3 py-2.5">
              <span className="text-brand-indigo-light text-sm">ℹ</span>
              <p className="text-xs text-ink-medium">
                Demo: <span className="text-white font-mono">admin@scaify.vn</span> / <span className="text-white font-mono">123456</span>
              </p>
            </div>

            {error && (
              <div className="alert-card danger animate-fade-in">
                <p className="text-xs font-medium text-danger-text">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              size="lg"
              className={`w-full mt-2 ${isLoading ? "opacity-70" : ""}`}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Đang đăng nhập...
                </span>
              ) : (
                "Đăng nhập →"
              )}
            </Button>
          </form>
        </div>

        {/* Footer note */}
        <p className="mt-6 text-center text-xs text-ink-low">
          API endpoint: <code className="rounded bg-white/6 px-1.5 py-0.5 font-mono text-ink-medium">/api/v1/auth/login</code>
        </p>
      </div>
    </div>
  );
}
