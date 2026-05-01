import { Mail, Lock, Eye, EyeOff, ArrowRight, Phone } from 'lucide-react';
import { useState } from 'react';
import Logo from '../components/Logo';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { loginUser } from '../api/client';
import type { AuthUser } from '../api/types';

export default function Login({
  onLogin,
  onRegisterClick,
}: {
  onLogin: (user: AuthUser) => void;
  onRegisterClick: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="flex min-h-screen">
      <section className="relative hidden w-[40%] flex-col justify-between overflow-hidden bg-primary p-12 lg:flex">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80"
            alt=""
            className="h-full w-full object-cover opacity-20 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-secondary/40" />
        </div>

        <div className="relative z-10 flex flex-col items-center text-center h-full justify-between py-12">
          
          <div className="flex flex-col items-center gap-4">
            <Logo className="h-20 w-auto max-w-[min(100%,240px)] drop-shadow-md lg:h-24" />
            <div>
              <h1 className="text-3xl font-display font-black tracking-tighter text-white lg:text-4xl">
                Scaify
              </h1>
              <p className="mt-2 text-xs font-display uppercase tracking-[0.22em] text-white/75">
                Trợ lý thuế AI
              </p>
            </div>
          </div>

          
          <div className="flex flex-col items-center max-w-sm">
            <div className="h-1 w-12 bg-white mb-8"></div>
            <h2 className="text-3xl font-display font-bold text-white mb-4 leading-tight">
              Nâng tầm quản trị thuế TMĐT với AI
            </h2>
            <p className="text-white/60 text-sm leading-relaxed">
              Đơn giản hóa việc đối soát dữ liệu và báo cáo tuân thủ hàng tháng cho shop TMĐT của bạn
            </p>
          </div>

          <div className="text-[10px] font-display tracking-widest text-white/40">
            © 2026 Scaify AI Intelligence
          </div>
        </div>
      </section>

      <section className="flex flex-1 flex-col items-center justify-center bg-surface px-6 py-12 lg:px-24">
        <div className="w-full max-w-[400px]">
          <header className="mb-10 text-center lg:text-left">
            <div className="mb-8 flex flex-col items-center justify-center gap-3 lg:hidden">
              <Logo className="mx-auto h-16 w-auto max-w-[200px]" />
              <div className="text-center">
                <p className="font-display text-2xl font-black tracking-tight text-primary">Scaify</p>
                <p className="mt-1 text-[10px] font-display uppercase tracking-[0.22em] text-outline">
                  Trợ lý thuế AI
                </p>
              </div>
            </div>
            <div className="text-center mb-8"> 
              <h2 className="text-3xl font-display font-bold text-primary mb-3">Chào mừng quay trở lại!</h2>
              <p className="text-sm text-outline">Thật tuyệt khi được gặp lại bạn</p>
            </div>
          </header>

          <form
            className="space-y-6"
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              setSubmitting(true);
              try {
                const user = await loginUser({ identifier, password });
                onLogin(user);
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Không thể đăng nhập.');
              } finally {
                setSubmitting(false);
              }
            }}
          >
            <Input
              label="Email hoặc số điện thoại"
              type="tel"
              name="phone"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder=""
              leftIcon={<Phone />}
              size="lg"
              required
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-display font-bold uppercase tracking-widest text-outline">
                  Mật khẩu
                </span>
                <button
                  type="button"
                  className="text-[10px] font-display font-bold tracking-widest text-primary hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative flex w-full items-center rounded-xl border border-outline-variant bg-white transition-all focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/5">
                <span className="pointer-events-none absolute left-3.5 text-outline">
                  <Lock size={18} />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-14 w-full rounded-xl bg-transparent pl-11 pr-12 text-on-surface outline-none placeholder:text-outline/60"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-outline transition-colors hover:text-primary"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="ml-1 flex items-center">
              <input
                type="checkbox"
                id="remember"
                className="size-4 rounded border-outline-variant text-primary focus:ring-primary"
              />
              <label htmlFor="remember" className="ml-2 text-xs font-medium text-outline">
                Ghi nhớ đăng nhập
              </label>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" block size="lg" disabled={submitting} className="gap-2 shadow-xl shadow-primary/20">
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Button>
          </form>

          <div className="mt-8 flex flex-col items-center space-y-6">
            <div className="flex w-full items-center gap-4">
              <div className="h-px flex-1 bg-outline-variant/30" />
              <span className="font-display text-[10px] font-bold uppercase tracking-widest text-outline">
                Hoặc tiếp tục với
              </span>
              <div className="h-px flex-1 bg-outline-variant/30" />
            </div>

            <div className="grid w-full grid-cols-2 gap-4">
              {/* Google */}
              <button className="flex items-center justify-center gap-3 h-12 rounded-xl border border-outline-variant bg-white text-sm font-medium hover:bg-gray-50 transition-colors">
                <img 
                  src="https://www.google.com/favicon.ico" 
                  className="w-5 h-5 object-contain" 
                  alt="Google" 
                />
                <span className="leading-none">Google</span>
              </button>

              {/* Zalo */}
              <button className="flex items-center justify-center gap-3 h-12 rounded-xl border border-outline-variant bg-white text-sm font-medium hover:bg-gray-50 transition-colors">
                <img 
                  src="https://upload.wikimedia.org/wikipedia/commons/9/91/Icon_of_Zalo.svg" 
                  className="w-5 h-5 object-contain" 
                  alt="Zalo" 
                />
                <span className="leading-none">Zalo</span>
              </button>
            </div>
          </div>

          <footer className="mt-12 text-center">
            <p className="text-sm text-outline">
              Chưa có tài khoản?{' '}
              <button
                type="button"
                onClick={onRegisterClick}
                className="font-bold text-primary hover:underline"
              >
                Đăng ký ngay
              </button>
            </p>
          </footer>
        </div>
      </section>
    </main>
  );
}
