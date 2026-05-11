import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useCallback, useState } from 'react';
import {
  ArrowRight, BarChart3, BookOpen, Bot, Brain, Check, FileSpreadsheet,
  HelpCircle, LayoutGrid, Lock, LineChart, PieChart, Shield, Sparkles,
  Store, Upload, Zap, Users, Info, Settings, Clock, CheckCircle2,
  AlertTriangle, RotateCcw, FileText, HeartHandshake, Target, CheckSquare
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

const HERO_IMG = 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=2000&q=80';

type ChartPeriod = 'week' | 'month' | 'quarter' | 'year';

const SHOP_CHART_META: { id: string; label: string; color: string }[] = [
  { id: 'a', label: 'Shop A', color: 'from-primary to-primary-container' },
  { id: 'b', label: 'Shop B', color: 'from-violet-500 to-indigo-600' },
  { id: 'c', label: 'Shop C', color: 'from-teal-500 to-emerald-600' },
];

const SHOP_HEIGHTS: Record<ChartPeriod, [number, number, number]> = {
  week: [72, 55, 68],
  month: [85, 62, 78],
  quarter: [70, 88, 65],
  year: [92, 75, 82],
};

const PERIOD_LABELS: Record<ChartPeriod, string> = {
  week: 'Tuần',
  month: 'Tháng',
  quarter: 'Quý',
  year: 'Năm',
};

const sectionMotion = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.18 },
  transition: { duration: 0.65, ease: 'easeOut' },
} as const;

function KaifyIllustrationLite() {
  return (
    <svg
      viewBox="0 0 1200 680"
      role="img"
      aria-label="Kaify Bot illustration showing contextual accounting assistant, evidence, tax preview, and next action"
      className="size-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="kaifyLiteSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a1535" />
          <stop offset="55%" stopColor="#2f2863" />
          <stop offset="100%" stopColor="#6f5af7" />
        </linearGradient>
        <linearGradient id="kaifyLiteCard" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#eef4ff" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="kaifyLiteBot" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <filter id="kaifyBlur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="26" />
        </filter>
        <filter id="kaifyLiteShadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#1a1535" floodOpacity="0.2" />
        </filter>
      </defs>

      <rect width="1200" height="680" rx="34" fill="url(#kaifyLiteSky)" />
      <circle cx="1020" cy="110" r="160" fill="#9f7aea" opacity="0.16" filter="url(#kaifyBlur)" />
      <circle cx="180" cy="555" r="190" fill="#2dd4bf" opacity="0.12" filter="url(#kaifyBlur)" />
      <circle cx="570" cy="210" r="240" fill="#f8d77a" opacity="0.12" filter="url(#kaifyBlur)" />

      <g opacity="0.16">
        <path d="M0 520 C170 480, 300 550, 450 510 S710 470, 860 520 S1040 570, 1200 510" fill="none" stroke="#ffffff" strokeWidth="2" />
        <path d="M0 585 C180 545, 320 615, 470 575 S760 525, 940 575 S1100 625, 1200 560" fill="none" stroke="#ffffff" strokeWidth="2" />
      </g>

      <g filter="url(#kaifyLiteShadow)">
        <rect x="76" y="88" width="250" height="90" rx="24" fill="url(#kaifyLiteCard)" />
        <text x="102" y="122" fill="#172554" fontSize="20" fontWeight="800" fontFamily="Arial, sans-serif">Shop A</text>
        <text x="102" y="148" fill="#64748b" fontSize="15" fontWeight="600" fontFamily="Arial, sans-serif">05/2026</text>
        <circle cx="252" cy="128" r="18" fill="#ede9fe" />
        <path d="M244 128 h16" stroke="#6d28d9" strokeWidth="5" strokeLinecap="round" />

        <rect x="80" y="228" width="290" height="148" rx="28" fill="url(#kaifyLiteCard)" />
        <text x="104" y="262" fill="#4f46e5" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Evidence</text>
        <rect x="104" y="284" width="72" height="58" rx="16" fill="#dbeafe" />
        <rect x="186" y="272" width="72" height="76" rx="16" fill="#c7d2fe" />
        <rect x="268" y="294" width="48" height="54" rx="16" fill="#a7f3d0" />
        <path d="M112 332 C154 322, 196 315, 226 304 S278 292, 306 286" fill="none" stroke="#4f46e5" strokeWidth="5" strokeLinecap="round" />

        <rect x="350" y="224" width="206" height="126" rx="28" fill="url(#kaifyLiteCard)" />
        <text x="376" y="260" fill="#0f172a" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Score</text>
        <text x="376" y="312" fill="#16a34a" fontSize="42" fontWeight="900" fontFamily="Arial, sans-serif">86</text>
        <text x="446" y="308" fill="#475569" fontSize="18" fontWeight="700" fontFamily="Arial, sans-serif">/100</text>

        <rect x="612" y="108" width="212" height="90" rx="26" fill="url(#kaifyLiteCard)" />
        <text x="638" y="144" fill="#0f172a" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Tax preview</text>
        <text x="638" y="170" fill="#64748b" fontSize="15" fontWeight="600" fontFamily="Arial, sans-serif">GTGT · TNCN · annualized</text>

        <rect x="452" y="412" width="306" height="168" rx="34" fill="url(#kaifyLiteBot)" />
        <circle cx="522" cy="500" r="38" fill="#ffffff" opacity="0.18" />
        <circle cx="522" cy="500" r="18" fill="#ffffff" opacity="0.95" />
        <text x="580" y="482" fill="#ffffff" fontSize="22" fontWeight="900" fontFamily="Arial, sans-serif">Kaify Bot</text>
        <text x="580" y="512" fill="#eef2ff" fontSize="16" fontWeight="600" fontFamily="Arial, sans-serif">Reads shop + period</text>
        <text x="580" y="540" fill="#dbeafe" fontSize="16" fontWeight="600" fontFamily="Arial, sans-serif">Replies like an accountant</text>

        <rect x="848" y="430" width="262" height="136" rx="30" fill="url(#kaifyLiteCard)" />
        <text x="874" y="466" fill="#0f172a" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Next action</text>
        <text x="874" y="496" fill="#475569" fontSize="15" fontWeight="600" fontFamily="Arial, sans-serif">Open the right shop</text>
        <text x="874" y="522" fill="#475569" fontSize="15" fontWeight="600" fontFamily="Arial, sans-serif">Check missing evidence</text>

        <path d="M330 272 C398 254, 424 276, 452 308" fill="none" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="6" strokeLinecap="round" />
        <path d="M612 508 C742 508, 792 502, 848 486" fill="none" stroke="#14b8a6" strokeWidth="7" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function KaifyIllustrationFlat() {
  return (
    <svg
      viewBox="0 0 1200 680"
      role="img"
      aria-label="Flat premium illustration of Kaify Bot with contextual accounting assistant, evidence, tax preview, and next action"
      className="mx-auto block h-auto w-full max-h-[min(20rem,50vh)] sm:max-h-[min(24rem,46vh)]"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="kaifyFlatSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#16132b" />
          <stop offset="60%" stopColor="#221c44" />
          <stop offset="100%" stopColor="#352b73" />
        </linearGradient>
        <linearGradient id="kaifyFlatCard" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#eff4ff" />
        </linearGradient>
        <linearGradient id="kaifyFlatBot" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6d28d9" />
          <stop offset="100%" stopColor="#4338ca" />
        </linearGradient>
        <linearGradient id="kaifyFlatAccent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#60a5fa" />
        </linearGradient>
        <filter id="kaifyFlatBlurFilter" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="kaifyFlatShadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="12" stdDeviation="14" floodColor="#0f172a" floodOpacity="0.18" />
        </filter>
      </defs>

      <rect width="1200" height="680" rx="34" fill="url(#kaifyFlatSky)" />
      <circle cx="1010" cy="120" r="170" fill="#8b5cf6" opacity="0.10" filter="url(#kaifyFlatBlurFilter)" />
      <circle cx="170" cy="552" r="184" fill="#14b8a6" opacity="0.08" filter="url(#kaifyFlatBlurFilter)" />
      <circle cx="586" cy="202" r="220" fill="#fbbf24" opacity="0.08" filter="url(#kaifyFlatBlurFilter)" />

      <g opacity="0.12">
        <path d="M60 516 H1140" fill="none" stroke="#ffffff" strokeWidth="1.5" />
        <path d="M90 584 H1110" fill="none" stroke="#ffffff" strokeWidth="1.5" />
      </g>

      <g filter="url(#kaifyFlatShadow)">
        <rect x="78" y="84" width="238" height="86" rx="22" fill="url(#kaifyFlatCard)" />
        <text x="104" y="118" fill="#0f172a" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Shop A</text>
        <text x="104" y="144" fill="#64748b" fontSize="14" fontWeight="600" fontFamily="Arial, sans-serif">05/2026 · Live context</text>
        <circle cx="250" cy="126" r="18" fill="#ede9fe" />
        <path d="M242 126 h16" stroke="#6d28d9" strokeWidth="5" strokeLinecap="round" />

        <rect x="78" y="228" width="274" height="146" rx="28" fill="url(#kaifyFlatCard)" />
        <text x="104" y="262" fill="#4f46e5" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Evidence</text>
        <rect x="104" y="284" width="70" height="56" rx="16" fill="#dbeafe" />
        <rect x="184" y="274" width="70" height="72" rx="16" fill="#c7d2fe" />
        <rect x="264" y="292" width="48" height="54" rx="16" fill="#a7f3d0" />
        <path d="M112 330 C154 320, 194 314, 224 302 S272 292, 302 286" fill="none" stroke="#4f46e5" strokeWidth="5" strokeLinecap="round" />

        <rect x="360" y="232" width="188" height="118" rx="28" fill="url(#kaifyFlatCard)" />
        <text x="386" y="266" fill="#0f172a" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Score</text>
        <text x="386" y="312" fill="#16a34a" fontSize="40" fontWeight="900" fontFamily="Arial, sans-serif">86</text>
        <text x="450" y="308" fill="#475569" fontSize="16" fontWeight="700" fontFamily="Arial, sans-serif">/100</text>

        <rect x="618" y="110" width="200" height="86" rx="24" fill="url(#kaifyFlatCard)" />
        <text x="642" y="144" fill="#0f172a" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Tax preview</text>
        <text x="642" y="170" fill="#64748b" fontSize="14" fontWeight="600" fontFamily="Arial, sans-serif">GTGT · TNCN · annualized</text>

        <rect x="456" y="418" width="292" height="164" rx="32" fill="url(#kaifyFlatBot)" />
        <circle cx="524" cy="500" r="36" fill="#ffffff" opacity="0.16" />
        <circle cx="524" cy="500" r="16" fill="#ffffff" opacity="0.95" />
        <text x="580" y="482" fill="#ffffff" fontSize="22" fontWeight="900" fontFamily="Arial, sans-serif">Kaify Bot</text>
        <text x="580" y="510" fill="#eef2ff" fontSize="15" fontWeight="600" fontFamily="Arial, sans-serif">Reads shop + period</text>
        <text x="580" y="536" fill="#dbeafe" fontSize="15" fontWeight="600" fontFamily="Arial, sans-serif">Replies like an accountant</text>

        <rect x="852" y="432" width="254" height="128" rx="28" fill="url(#kaifyFlatCard)" />
        <text x="878" y="466" fill="#0f172a" fontSize="18" fontWeight="800" fontFamily="Arial, sans-serif">Next action</text>
        <text x="878" y="494" fill="#475569" fontSize="14" fontWeight="600" fontFamily="Arial, sans-serif">Open the right shop</text>
        <text x="878" y="520" fill="#475569" fontSize="14" fontWeight="600" fontFamily="Arial, sans-serif">Check missing evidence</text>

        <path d="M316 270 C370 256, 412 270, 456 306" fill="none" stroke="url(#kaifyFlatAccent)" strokeOpacity="0.72" strokeWidth="6" strokeLinecap="round" />
        <path d="M618 500 C734 500, 792 494, 852 486" fill="none" stroke="url(#kaifyFlatAccent)" strokeOpacity="0.78" strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function DashboardMock() {
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('month');
  const heights = SHOP_HEIGHTS[chartPeriod];

  return (
    <div className="relative mx-auto w-full max-w-lg hidden lg:block">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-primary/25 via-white/40 to-secondary/15 blur-2xl" aria-hidden />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-white/60 bg-white/95 shadow-[0_32px_90px_-24px_rgba(65,54,195,0.35)] backdrop-blur-sm"
      >
        <div className="flex items-center gap-2 border-b border-outline-variant/50 bg-gradient-to-r from-surface-container-low to-white px-4 py-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-red-400/90" />
            <span className="size-2.5 rounded-full bg-amber-400/90" />
            <span className="size-2.5 rounded-full bg-emerald-400/90" />
          </div>
          <p className="ml-2 font-display text-[10px] font-bold uppercase tracking-widest text-outline">
            Scaify · Bảng điều khiển
          </p>
        </div>
        <div className="grid gap-0 md:grid-cols-[88px_1fr]">
          <div className="hidden flex-col gap-2 border-r border-outline-variant/40 bg-surface-container-low/90 p-3 md:flex">
            <div className="rounded-lg bg-primary/12 p-2 text-primary shadow-sm">
              <PieChart className="mx-auto size-5" />
            </div>
            <div className="rounded-lg p-2 text-outline transition-colors hover:bg-white">
              <Upload className="mx-auto size-5" />
            </div>
            <div className="rounded-lg p-2 text-outline transition-colors hover:bg-white">
              <Store className="mx-auto size-5" />
            </div>
          </div>
          <div className="space-y-4 p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-xs font-bold text-outline">Báo cáo tháng 05/2026</p>
                <p className="text-lg font-bold tracking-tight text-on-surface">Compliance Score: 85/100</p>
              </div>
              <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Đã đồng bộ
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-primary/8 to-white p-4 shadow-sm">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-primary">
                  Doanh thu thuần
                </p>
                <p className="mt-1 text-[10px] text-outline">Sau khi trừ chi phí / hoàn</p>
                <p className="mt-2 font-display text-2xl font-black tabular-nums tracking-tight text-on-surface">
                  128,4 tr
                </p>
              </div>
              <div className="rounded-xl border-2 border-secondary/25 bg-gradient-to-br from-secondary/8 to-white p-4 shadow-sm">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-secondary">
                  Lệch dữ liệu
                </p>
                <p className="mt-1 text-[10px] text-outline">Dữ liệu bán hàng vs Chứng cứ</p>
                <p className="mt-2 font-display text-2xl font-black tabular-nums tracking-tight text-red-600">
                  2 Cảnh báo
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-amber-400/50 bg-amber-500/[0.06] p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[10px] font-bold uppercase tracking-wider text-amber-900">
                    Phát hiện bất thường
                  </p>
                  <p className="mt-1 text-[10px] leading-relaxed text-outline">
                    Dữ liệu tháng này đang lệch giữa nguồn bán hàng và chứng cứ giao dịch. Cần tải lại file liên quan để tính toán lại.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-outline-variant/50 bg-surface-container-low/80 p-3">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-on-surface">Trạng thái theo shop</span>
                </div>
                <BarChart3 className="size-4 shrink-0 text-primary" />
              </div>
              <div className="mb-3 flex flex-wrap gap-1">
                {(Object.keys(PERIOD_LABELS) as ChartPeriod[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setChartPeriod(p)}
                    className={`rounded-lg px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wide transition-colors ${
                      chartPeriod === p
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-white text-outline hover:bg-primary/10 hover:text-primary'
                    }`}
                  >
                    {PERIOD_LABELS[p]}
                  </button>
                ))}
              </div>
              <div className="flex h-[7rem] items-end justify-center gap-3 sm:gap-4 px-1 pt-1">
                {SHOP_CHART_META.map((shop, i) => {
                  const barPx = Math.max(28, Math.round((heights[i] / 100) * 104));
                  return (
                    <div key={shop.id} className="flex max-w-[4rem] flex-1 flex-col items-center gap-1">
                      <div
                        className={`w-full rounded-t-lg bg-gradient-to-t shadow-inner ${shop.color}`}
                        style={{ height: `${barPx}px` }}
                      />
                      <span className="text-center font-display text-[9px] font-bold uppercase tracking-wide text-outline">
                        {shop.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function LandingPage() {
  const scrollToFlow = useCallback(() => {
    document.getElementById('flow')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="intro-page bg-[#f7f6fb] text-on-surface overflow-hidden">
      {/* 1. Hero section */}
      <section id="hero" className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="" className="size-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1a1535]/95 via-[#2d265c]/95 to-primary/80" />
        </div>
        <div className="relative mx-auto grid max-w-[85rem] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16 lg:px-8 lg:py-28">
          <div className="text-white">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.16em] backdrop-blur-sm"
            >
               <Sparkles className="size-4 text-amber-200" />
               Dành riêng cho HKD nền tảng không thanh toán
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.95, delay: 0.12, ease: 'easeOut' }}
              className="flex flex-col font-display text-5xl font-black leading-[1.08] tracking-tight md:text-6xl lg:text-[4.4rem] xl:text-7xl"
            >
              <span>Scaify</span>
              Đối soát thông minh
        
              <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">
              Thuế vụ nhẹ tênh
              </span>
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.95, delay: 0.24, ease: 'easeOut' }}
              className="mt-8 max-w-xl"
            >
              <p className="text-lg font-medium text-white/90 mb-4">Giải pháp AI Copilot giúp người bán Facebook, Zalo, Website, TikTok:</p>
              <ul className="space-y-3">
                {[
                  'Đối soát tự động doanh thu tự ghi với ảnh chuyển khoản/hóa đơn',
                  'Sử dụng AI (OCR + VLM) trích xuất dữ liệu không cần nhập tay',
                  'Cảnh báo sớm khi dữ liệu lệch, thiếu chứng từ hoặc hồ sơ có rủi ro',
                  'Giải thích minh bạch cách tính thuế GTGT & TNCN theo bối cảnh',
                  'Chuẩn bị hồ sơ hoàn chỉnh, sẵn sàng rà soát hoặc bàn giao',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-3 text-white/80">
                    <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />
                    <span className="text-base">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.95, delay: 0.36, ease: 'easeOut' }}
              className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap"
            >
              <Link to="/register" className="w-full sm:w-auto">
                <button type="button" className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-white px-8 py-4 font-display text-base font-bold text-primary shadow-xl transition-all hover:bg-violet-50 hover:opacity-90">
                  Dùng thử demo
                  <ArrowRight size={20} />
                </button>
              </Link>
              <button type="button" onClick={scrollToFlow} className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-white/50 bg-white/5 px-8 py-4 font-display text-base font-bold text-white backdrop-blur-sm transition-all hover:bg-white/15">
                Xem cách hoạt động
              </button>
            </motion.div>
          </div>
          <DashboardMock />
        </div>
      </section>

      {/* 2. Vấn đề của người bán */}
      <motion.section {...sectionMotion} className="py-16 sm:py-20 bg-white border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-2xl font-black tracking-tight text-on-surface md:text-3xl">
              Nỗi đau khi bán hàng không có báo cáo đối soát từ sàn
            </h2>
          </div>
          <div className="grid items-stretch gap-12 lg:grid-cols-2">
            <div className="h-full">
              <div className="intro-lift flex h-full flex-col justify-center rounded-2xl border border-outline-variant/50 bg-surface p-8">
                <h3 className="font-display text-lg font-bold mb-4 text-primary">Nếu bán qua Facebook, Zalo, Website, bạn thường:</h3>
                <ul className="space-y-4">
                  {[
                    { icon: FileSpreadsheet, text: 'Phải tự ghi chép doanh thu thủ công vì không có settlement tự động' },
                    { icon: Upload, text: 'Ảnh màn hình chuyển khoản, hóa đơn nằm rải rác trong điện thoại' },
                    { icon: FileText, text: 'Mất rất nhiều thời gian gom và đối chiếu để biết đã nhận đủ tiền chưa' },
                    { icon: Clock, text: 'Thiếu hệ thống lưu trữ khiến việc tra soát lại lúc cuối năm là ác mộng' }
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-lg text-primary"><item.icon size={20} /></div>
                      <span className="text-outline font-medium">{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="h-full">
              <div className="intro-lift flex h-full flex-col justify-center rounded-2xl border border-red-100 bg-red-50 p-8">
                <h3 className="font-display text-lg font-bold mb-6 text-red-700">Rủi ro khi dữ liệu và chứng từ không khớp:</h3>
                <ul className="space-y-5">
                  {[
                    'Dễ bị bất ngờ khi doanh thu, chứng từ và số ghi chép lệch nhau',
                    'Tính sai thuế vì không hiểu tỷ lệ GTGT và TNCN theo ngành nghề',
                    'Không giải trình được với cơ quan thuế do thiếu ảnh chứng từ gốc',
                    'Nguy cơ bị phạt, truy thu thuế do số liệu ghi chép và thực tế lệch nhau'
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <AlertTriangle className="size-6 text-red-500 shrink-0 mt-0.5" />
                      <span className="text-red-900 text-base font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 3. Scaify giải quyết gì & 8. Định vị sản phẩm */}
      <motion.section {...sectionMotion} className="py-16 sm:py-20 bg-[#f7f6fb] border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary mb-4">Không chỉ là máy tính thuế</p>
            <h2 className="font-display text-2xl font-black tracking-tight text-on-surface md:text-3xl">
              Một nơi để hiểu toàn bộ dữ liệu <br className="hidden md:block"/> tài chính của shop
            </h2>
            <p className="mt-5 text-base text-outline leading-relaxed">
              Scaify không chỉ tính thuế. Scaify là <strong className="text-primary">Compliance Copilot</strong> & <strong className="text-primary">Data Room</strong> cho shop TMĐT.
            </p>
          </div>
          
          <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Đọc dữ liệu bằng AI', desc: 'Sử dụng OCR/VLM để trích xuất tự động thông tin từ ảnh chụp chuyển khoản, hóa đơn mà không cần nhập tay.' },
              { title: 'Đối soát tự động', desc: 'Tìm ra khác biệt giữa sổ tự ghi và chứng cứ thực tế, phát hiện lệch số tiền hoặc thiếu giao dịch.' },
              { title: 'Cảnh báo rủi ro hồ sơ', desc: 'Theo dõi lệch dữ liệu, chứng từ thiếu, dữ liệu OCR cần review và các dấu hiệu cần xử lý sớm.' },
              { title: 'Giải thích thuế minh bạch', desc: 'Tính đúng tỷ lệ GTGT/TNCN theo nhóm ngành và giải thích căn cứ rõ ràng theo nghị định pháp luật.' }
            ].map((feature, i) => (
              <div key={i} className="intro-lift rounded-2xl border border-outline-variant/40 bg-white p-6 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black font-display mb-4">
                  {i + 1}
                </div>
                <h3 className="text-base font-bold font-display mb-2">{feature.title}</h3>
                <p className="text-sm text-outline leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 4. Tính năng chính */}
      <motion.section {...sectionMotion} className="py-16 sm:py-20 bg-white border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-2xl font-black tracking-tight text-on-surface md:text-3xl">
              Những gì Scaify làm được
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[
              { title: '1. Upload CSV & Ảnh', desc: 'Tải lên bảng doanh thu tự ghi và ảnh chứng cứ thanh toán, Scaify sẽ làm phần còn lại.', icon: Upload },
              { title: '2. Đối soát bằng AI', desc: 'Hệ thống tự động dùng OCR/VLM để so khớp dữ liệu bán hàng và chứng cứ thực tế.', icon: CheckSquare },
              { title: '3. Theo dõi rủi ro hồ sơ', desc: 'Cảnh báo các trạng thái OK / CONFIRM / WARNING để bạn biết cần xử lý gì trước khi kê khai.', icon: Shield },
              { title: '4. Explain Tax', desc: 'Giải thích chi tiết công thức thuế, không bù trừ (non-payment scope), trích dẫn điều luật.', icon: HelpCircle },
              { title: '5. Sửa lỗi linh hoạt', desc: 'Cho phép người dùng sửa dữ liệu nhận diện sai và tính toán lại ngay tức thì.', icon: RotateCcw },
              { title: '6. Dashboard trực quan', desc: 'Theo dõi tổng quan % ngưỡng, tiền thuế GTGT/TNCN phải nộp và Mức độ sẵn sàng kê khai.', icon: PieChart },
              { title: '7. Báo cáo hàng tháng', desc: 'Tổng hợp rủi ro, nhắc nhở xử lý và lưu trữ hồ sơ ngăn nắp để cuối năm bàn giao kê khai.', icon: BarChart3 },
              { title: '8. An toàn & Bảo mật', desc: 'Mã hóa thông tin cá nhân và dữ liệu tài chính của người dùng.', icon: Lock },
            ].map((feat, idx) => (
              <div key={idx} className="intro-lift rounded-2xl border border-outline-variant/50 bg-surface p-6">
                <feat.icon className="size-8 text-primary mb-4" />
                <h3 className="font-display text-base font-bold mb-2">{feat.title}</h3>
                <p className="text-sm text-outline leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 5. Kaify Bot — Siêu trợ lý cá nhân hóa */}
      <motion.section
        {...sectionMotion}
        className="relative overflow-hidden border-b border-black/[0.06] bg-[#0A051E] py-20 sm:py-32"
      >
        {/* Nền dark mode premium */}
        <div className="absolute inset-0">
          <div className="absolute -left-[20%] top-0 size-[40rem] rounded-full bg-indigo-600/20 blur-[120px]" />
          <div className="absolute -right-[10%] bottom-0 size-[35rem] rounded-full bg-violet-600/20 blur-[120px]" />
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03]" />
        </div>

        <div className="relative mx-auto max-w-[85rem] px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
            {/* Nội dung bên trái */}
            <div className="order-2 lg:order-1">
              <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.15em] text-violet-300 backdrop-blur-sm">
                <Bot className="size-4" />
                Kaify Bot
              </div>
              
              <h2 className="mb-6 font-display text-4xl font-black leading-[1.1] tracking-tight text-white md:text-5xl lg:text-[3.5rem]">
                Không chỉ là AI.<br />
                Đây là{' '}
                <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                  trợ lý kế toán riêng
                </span>{' '}
                của bạn.
              </h2>
              
              <p className="mb-8 text-lg leading-relaxed text-indigo-100/80">
                Kaify Bot vượt xa các công cụ hỏi đáp thông thường. Nó <strong className="text-white">hiểu sâu sắc bối cảnh</strong> của bạn: từ shop bạn đang quản lý, kỳ kế toán, đến từng chứng từ và cảnh báo cụ thể. Sự cá nhân hóa tuyệt đối giúp nâng tầm giá trị sản phẩm.
              </p>

              <div className="space-y-6">
                {[
                  {
                    icon: Brain,
                    title: 'Trí tuệ thấu hiểu bối cảnh của bạn',
                    desc: 'Bot phân tích đúng hồ sơ đang mở, kết hợp với RAG pháp lý để đưa ra tư vấn chính xác, sát thực tế, không chung chung.'
                  },
                  {
                    icon: HeartHandshake,
                    title: 'Cá nhân hóa như trợ lý kế toán chuyên trách',
                    desc: 'Nhớ lịch sử, gợi ý xử lý chứng từ thiếu, và hướng dẫn từng bước chuẩn bị trước khi kê khai dựa trên thực trạng shop của bạn.'
                  },
                  {
                    icon: Target,
                    title: 'Ra quyết định điềm tĩnh, có căn cứ',
                    desc: 'Mọi tư vấn đều trích dẫn rõ ràng từ dữ liệu thực tế và quy định hiện hành, mang lại sự an tâm tuyệt đối.'
                  }
                ].map((feat, idx) => (
                  <div key={idx} className="group relative rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-all hover:bg-white/10">
                    <div className="flex gap-4">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-500/25">
                        <feat.icon className="size-6" />
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-bold text-white mb-1.5">{feat.title}</h3>
                        <p className="text-indigo-100/70 leading-relaxed text-sm">{feat.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hình minh họa bên phải */}
            <div className="order-1 lg:order-2 relative">
              <div className="relative rounded-[2rem] border border-white/10 bg-white/5 p-2 shadow-2xl backdrop-blur-xl">
                <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-tr from-violet-500 via-fuchsia-500 to-indigo-500 opacity-20 blur-xl" />
                <div className="relative overflow-hidden rounded-3xl bg-[#0f0d1f] aspect-square lg:aspect-auto lg:h-[600px]">
                  <img 
                    src="/kaify_bot.png" 
                    alt="Kaify Bot - Trợ lý AI cá nhân hóa" 
                    className="w-full h-full object-cover opacity-90 transition-transform duration-700 hover:scale-105"
                  />
                  {/* Overlay chat UI ảo */}
                  <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-white/10 bg-black/50 p-4 backdrop-blur-xl">
                    <div className="flex gap-3 mb-4">
                      <div className="size-8 shrink-0 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-violet-500/30">
                        <Bot size={16} />
                      </div>
                      <div className="rounded-2xl rounded-tl-sm bg-white/10 px-4 py-3 text-sm leading-relaxed text-white/95 shadow-sm border border-white/10 backdrop-blur-md">
                        <p>Dữ liệu Shop A kỳ 05/2026 có mức độ hoàn thiện 86/100. Tôi đã rà soát và thấy thiếu 3 chứng từ doanh thu. Bạn có muốn xem danh sách chi tiết để xử lý không?</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-11 flex-1 rounded-xl bg-white/5 border border-white/10 px-4 flex items-center transition-colors hover:bg-white/10">
                        <span className="text-white/40 text-sm">Nhập yêu cầu cho Kaify...</span>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-600/30 transition-transform hover:scale-105 cursor-pointer">
                        <ArrowRight size={18} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 6. Flow sử dụng */}
      <motion.section {...sectionMotion} id="flow" className="py-16 sm:py-20 bg-[#1a1535] text-white border-b border-outline-variant/30 relative">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="font-display text-2xl font-black tracking-tight md:text-3xl">
              Cách Scaify hoạt động
            </h2>
            <p className="mt-4 text-base text-white/70">Một quy trình chuẩn mực, tự động hóa toàn bộ công sức thủ công.</p>
          </div>
          
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm md:p-12">
            <ol className="relative border-l-2 border-white/20 ml-4 md:ml-6 space-y-8">
              {[
                'Đăng nhập và Chọn shop',
                'Upload dữ liệu bán hàng và chứng cứ',
                'Hệ thống lưu lại dữ liệu & Đối soát',
                'Hệ thống cảnh báo rủi ro thông minh',
                'Người dùng sửa dữ liệu nếu cần',
                'Hệ thống tính lại tự động',
                'Xem báo cáo hàng tháng và Mức độ sẵn sàng kê khai',
                'Cuối năm xuất bộ hồ sơ tổng hợp'
              ].map((step, idx) => (
                <li key={idx} className="intro-flow-step relative ml-8 rounded-2xl px-3 py-2 md:ml-12">
                  <span className="absolute -left-[2.85rem] md:-left-[3.85rem] flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-[#1a1535] rounded-full ring-4 ring-primary text-white font-black font-display text-sm md:text-base transition-all duration-200 ease-out">
                    {idx + 1}
                  </span>
                  <h3 className="text-sm md:text-base font-display font-bold pt-1 md:pt-2">{step}</h3>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </motion.section>

      {/* 7. Lợi ích */}
      <motion.section {...sectionMotion} className="py-16 sm:py-20 bg-white border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-2xl font-black tracking-tight text-on-surface md:text-3xl">
              Scaify giúp bạn làm gì tốt hơn?
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              'Tiết kiệm thời gian đối soát thủ công',
              'Giảm lỗi nhập liệu',
              'Dễ hiểu dữ liệu và cảnh báo',
              'Có lịch sử để xem lại bất cứ lúc nào',
              'Có báo cáo rõ ràng hàng tháng',
              'Có hồ sơ hoàn chỉnh để chuẩn bị kê khai cuối năm'
            ].map((benefit, idx) => (
              <div key={idx} className="intro-lift flex items-center gap-4 rounded-2xl border border-outline-variant/40 bg-surface p-6">
                <div className="bg-emerald-100 text-emerald-600 p-2 rounded-full shrink-0">
                  <Check className="size-6" />
                </div>
                <span className="font-medium text-on-surface text-base">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 8. Dành cho ai */}
      <motion.section {...sectionMotion} className="py-16 sm:py-20 bg-[#f7f6fb]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-2xl font-black tracking-tight text-on-surface md:text-3xl">
              Scaify phù hợp với ai?
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Chủ shop TMĐT', desc: 'Bán hàng trên nền tảng phi thanh toán (website, Facebook, Zalo...).', icon: Store },
              { title: 'Người quản lý', desc: 'Cần theo dõi dữ liệu tài chính hàng tháng chặt chẽ.', icon: LineChart },
              { title: 'Nhà bán hàng', desc: 'Cần hồ sơ rõ ràng, minh bạch để chủ động tuân thủ thuế.', icon: Target },
              { title: 'Kế toán / Dịch vụ thuế', desc: 'Cần dữ liệu sạch để xử lý và khai báo nhanh hơn.', icon: HeartHandshake }
            ].map((audience, idx) => (
              <div key={idx} className="intro-lift rounded-3xl border border-outline-variant/30 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6">
                  <audience.icon className="size-8" />
                </div>
                <h3 className="font-display text-lg font-bold mb-3">{audience.title}</h3>
                <p className="text-sm text-outline">{audience.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 9. Final CTA */}
      <motion.section {...sectionMotion} className="py-16 sm:py-24 bg-primary text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1554224154-26032ffc0d04?auto=format&fit=crop&w=2000&q=80')] opacity-10 mix-blend-overlay bg-cover bg-center" />
        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl font-black tracking-tight md:text-4xl lg:text-5xl mb-6">
            Bắt đầu với Scaify ngay hôm nay
          </h2>
          <p className="text-base text-white/80 mb-10 max-w-2xl mx-auto leading-relaxed">
            Upload dữ liệu, xem cảnh báo, sửa sai và theo dõi hồ sơ của bạn theo từng tháng.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <button type="button" className="inline-flex w-full sm:w-auto items-center justify-center rounded-2xl bg-white px-10 py-5 font-display text-lg font-bold text-primary shadow-xl transition-all hover:bg-violet-50">
                Dùng thử demo
              </button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <button type="button" className="inline-flex w-full sm:w-auto items-center justify-center rounded-2xl border-2 border-white/50 bg-white/10 px-10 py-5 font-display text-lg font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20">
                Xem cách hoạt động
              </button>
            </Link>
            <a href="mailto:support@scaify.app" className="w-full sm:w-auto text-white/70 hover:text-white font-medium px-4 py-4 underline underline-offset-4 text-center">
              Liên hệ team
            </a>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
