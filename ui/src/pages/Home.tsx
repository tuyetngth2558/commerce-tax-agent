import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import ExplainTaxModal from '../components/tax/ExplainTaxModal';
import CorrectionModal from '../components/tax/CorrectionModal';
import {
  ShoppingCart,
  Store,
  PlusCircle,
  Upload,
  PieChart,
  AlertTriangle,
  RefreshCcw,
  Info,
  ArrowRight,
  Receipt,
  Landmark,
  ShieldAlert,
  ChevronDown,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import type { SyncStatus } from '../types/status';
import { getHealth, getStores } from '../api/client';
import type { AuthUser, StoreSummary } from '../api/types';
import { useJobs } from '../hooks/useJobs';
import { useLatestCompletedTax } from '../hooks/useLatestCompletedTax';
import { formatVnd } from '../lib/format';

type HomeProps = {
  onNavigate?: (id: string) => void;
  currentUser?: AuthUser | null;
};

export default function Home({ onNavigate, currentUser }: HomeProps) {
  const go = (id: string) => onNavigate?.(id);
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const { jobs } = useJobs(12000);
  const { tax, jobId, refetchTax } = useLatestCompletedTax(jobs);
  const [explainOpen, setExplainOpen] = useState(false);
  const [explainCode, setExplainCode] = useState<string | null>(null);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);

  useEffect(() => {
    void getHealth()
      .then(() => setApiOk(true))
      .catch(() => setApiOk(false));
    void getStores()
      .then((data) => setStores(data.stores))
      .catch(() => setStores([]));
  }, []);

  const processingCount = jobs.filter((j) => j.status === 'processing').length;
  const anyDone = jobs.some((j) => j.status === 'done');
  const annualized = tax?.tax_result?.annualized_revenue;
  const totalTax = tax?.tax_result?.total_tax_due;
  const ar = typeof annualized === 'number' ? annualized : Number(annualized);
  const tt = typeof totalTax === 'number' ? totalTax : Number(totalTax);

  const syncRows: { label: string; status: SyncStatus }[] = [
    {
      label: 'Máy chủ tính thuế (API)',
      status: apiOk === null ? 'processing' : apiOk ? 'synced' : 'error',
    },
    {
      label: 'Phiên xử lý trên máy chủ',
      status: processingCount > 0 ? 'processing' : jobs.some((j) => j.status === 'error') ? 'error' : 'synced',
    },
    {
      label: 'Dữ liệu thuế (phiên mới nhất)',
      status: !anyDone ? 'synced' : tax ? 'synced' : 'processing',
    },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0 },
  };

  const alerts = tax?.alerts ?? [];
  const visibleStores = stores;
  const platformIcon = (code?: string | null) => {
    const c = String(code ?? '').toLowerCase();
    return c.includes('shop') ? ShoppingCart : Store;
  };
  const openExplain = (code: string | null) => {
    setExplainCode(code);
    setExplainOpen(true);
  };

  const dash = tax?.dashboard ?? {};
  const netRev = Number(tax?.tax_result?.net_revenue ?? 0) || 0;
  const totalTaxDue = Number(tax?.tax_result?.total_tax_due ?? 0) || 0;
  const gtgt = Number(tax?.tax_result?.gtgt_due ?? 0) || 0;
  const tncn = Number(tax?.tax_result?.tncn_due ?? 0) || 0;
  const whG = Number(tax?.tax_result?.tax_withheld_gtgt ?? 0) || 0;
  const whN = Number(tax?.tax_result?.tax_withheld_tncn ?? 0) || 0;
  const pctTh = Math.min(100, Math.round(Number(dash.pct_of_threshold ?? 0) || 0));
  const discrepancyBanner = alerts.some(
    (a) =>
      String(a.code).toUpperCase().includes('DISC') ||
      String(a.message).toLowerCase().includes('lệch')
  );

  const quickActions = [
    {
      icon: Upload,
      label: 'Upload',
      onClick: () => go('upload'),
    },
    {
      icon: PieChart,
      label: 'B\u00e1o c\u00e1o',
      onClick: () => go('reports'),
    },
    {
      icon: AlertTriangle,
      label: 'Gi\u1ea3i th\u00edch',
      onClick: () => (jobId ? openExplain(null) : go('upload')),
    },
    {
      icon: RefreshCcw,
      label: 'T\u00ednh l\u1ea1i',
      onClick: () => (jobId ? setCorrectionOpen(true) : go('upload')),
    },
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-10 sm:space-y-12"
    >
      <section>
        <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="mb-2 font-display text-2xl font-bold text-on-surface sm:text-3xl">
              Chào mừng, {currentUser?.full_name ?? 'bạn'}
            </h1>
            <p className="text-sm leading-relaxed text-outline">
              Hãy quản lý dữ liệu thuế của bạn hôm nay.
            </p>
            {tax?.tax_result && (
              <p className="mt-3 text-xs text-outline sm:text-sm">
                <span className="font-semibold text-on-surface">Phiên gần nhất:</span>{' '}
                Doanh thu quy đổi năm {formatVnd(Number.isFinite(ar) ? ar : 0)} — Tổng thuế ước tính{' '}
                {formatVnd(Number.isFinite(tt) ? tt : 0)}
              </p>
            )}
          </div>

          <div className="relative z-20 w-full sm:w-auto lg:shrink-0">
            <div className="group/menu relative inline-block w-full sm:w-auto">
              <Button
                type="button"
                variant="primary"
                size="md"
                className="w-full justify-between rounded-lg px-4 shadow-sm shadow-primary/10 sm:w-auto sm:min-w-[170px]"
                aria-haspopup="menu"
                aria-expanded={quickActionsOpen}
                onClick={() => setQuickActionsOpen((open) => !open)}
              >
                <span>Thao t&aacute;c nhanh</span>
                <ChevronDown
                  size={16}
                  className={`transition-transform group-hover/menu:rotate-180 ${
                    quickActionsOpen ? 'rotate-180' : ''
                  }`}
                />
              </Button>

              <div
                role="menu"
                className={`absolute right-0 top-full z-30 mt-2 w-full min-w-[210px] rounded-xl border border-outline-variant bg-white p-2 shadow-xl shadow-primary/10 transition-all group-hover/menu:visible group-hover/menu:translate-y-0 group-hover/menu:opacity-100 sm:w-[220px] ${
                  quickActionsOpen
                    ? 'visible translate-y-0 opacity-100'
                    : 'invisible translate-y-1 opacity-0'
                }`}
              >
                {quickActions.map(({ icon: Icon, label, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onClick();
                    }}
                    className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-display text-sm font-bold text-on-surface transition-colors hover:bg-surface hover:text-primary focus:bg-surface focus:text-primary focus:outline-none"
                  >
                    <Icon size={16} className="shrink-0" />
                    <span className="leading-tight">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {jobId && tax?.tax_result && (
          <motion.section variants={item} className="mb-10 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-outline">
                  Doanh thu thuần
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-primary">
                  {formatVnd(netRev)}
                </p>
              </div>
              <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-outline">
                  Tổng thuế phải nộp
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-primary">
                  {formatVnd(totalTaxDue)}
                </p>
                <p className="mt-1 text-[11px] text-outline">Ước tính (tax preview)</p>
              </div>
              <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-outline">
                  Số cảnh báo
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-primary">{alerts.length}</p>
              </div>
            </div>

            {(discrepancyBanner || pctTh >= 80) && (
              <div className="space-y-2">
                {discrepancyBanner && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    <strong>Phát hiện lệch dữ liệu giữa CSV và OCR/VLM</strong> — xem chi tiết trong
                    danh sách cảnh báo hoặc mở Giải thích.
                  </div>
                )}
                {pctTh >= 80 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                    <strong>Theo dõi ngưỡng doanh thu</strong> (~{pctTh}% so với tham chiếu nội bộ 500
                    triệu).
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
                <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-outline">
                  Doanh thu quy đổi năm &amp; ngưỡng
                </p>
                <div className="mb-2 h-3 w-full overflow-hidden rounded-full bg-surface-container">
                  <div
                    className="h-full rounded-full bg-primary-container"
                    style={{ width: `${pctTh}%` }}
                  />
                </div>
                <p className="text-xs text-outline">
                  Mốc tham chiếu 500.000.000 VND —{' '}
                  {pctTh >= 100 ? (
                    <span className="font-semibold text-amber-800">Đã vượt / sát ngưỡng</span>
                  ) : (
                    <span>Còn trong ngưỡng (ước lượng)</span>
                  )}
                </p>
              </div>
              <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-outline">
                  <Receipt className="size-4 text-primary" />
                  Thuế (GTGT / TNCN / khấu trừ)
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex justify-between">
                    <span className="text-outline">GTGT</span>
                    <span className="font-mono font-semibold">{formatVnd(gtgt)}</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-outline">TNCN</span>
                    <span className="font-mono font-semibold">{formatVnd(tncn)}</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-outline">Đã khấu trừ</span>
                    <span className="font-mono">{formatVnd(whG + whN)}</span>
                  </li>
                  <li className="flex justify-between border-t border-outline-variant/40 pt-2 font-semibold text-on-surface">
                    <span>Còn phải nộp (ước)</span>
                    <span className="font-mono">{formatVnd(totalTaxDue)}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-outline">
                Hoạt động gần đây
              </p>
              <ul className="space-y-2 text-sm text-on-surface">
                <li className="flex items-center gap-2">
                  <Landmark className="size-4 text-emerald-600" />
                  Đã tải dữ liệu (phiên có trên máy chủ)
                </li>
                <li className="flex items-center gap-2">
                  <ShieldAlert className="size-4 text-emerald-600" />
                  OCR / parse CSV hoàn tất
                </li>
                <li className="flex items-center gap-2">
                  <Receipt className="size-4 text-emerald-600" />
                  Đã tính thuế (preview)
                </li>
              </ul>
            </div>
          </motion.section>
        )}

        <div>
          {/* Shop cards */}
          <div className="-mx-2 flex gap-4 overflow-x-auto px-2 pb-4 no-scrollbar lg:mx-0 lg:px-0">
            {visibleStores.length > 0 ? (
              visibleStores.map((store, index) => {
                const PlatformIcon = platformIcon(store.platform.code);
                const latestRevenue = Number(store.latest_report?.net_revenue ?? 0);

                return (
                  <motion.div
                    key={store.id}
                    variants={item}
                    className={`group flex min-w-[280px] cursor-pointer flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm transition-all hover:border-primary sm:min-w-[300px] sm:p-6 ${
                      index === 0
                        ? 'border-2 border-primary/20'
                        : 'border border-outline-variant'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="rounded-xl bg-primary/10 p-3 transition-colors group-hover:bg-primary group-hover:text-white">
                        <PlatformIcon
                          size={24}
                          className="text-primary group-hover:text-white"
                        />
                      </div>
                      <StatusBadge status="synced" />
                    </div>

                    <div>
                      <h3 className="font-display text-lg font-bold text-on-surface">
                        {store.store_name ?? 'Chưa đặt tên shop'}
                      </h3>
                      <p className="font-mono text-xs text-outline">
                        ID: {store.store_code ?? store.id}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t border-surface-container pt-4">
                      <span className="font-display text-[11px] font-bold uppercase tracking-wider text-secondary">
                        {store.latest_period
                          ? `Kỳ gần nhất ${store.latest_period}`
                          : 'Chưa có báo cáo'}
                      </span>
                      <ArrowRight
                        size={16}
                        className="text-outline transition-transform group-hover:translate-x-1"
                      />
                    </div>

                    {Number.isFinite(latestRevenue) && latestRevenue > 0 && (
                      <p className="font-mono text-xs text-outline">
                        Doanh thu thuần: {formatVnd(latestRevenue)}
                      </p>
                    )}
                  </motion.div>
                );
              })
            ) : (
              <motion.div
                variants={item}
                className="flex min-w-[280px] flex-col justify-center rounded-2xl border border-dashed border-outline-variant bg-white p-6 text-sm text-outline sm:min-w-[300px]"
              >
                Chưa có shop trong database.
              </motion.div>
            )}

            <motion.button
              type="button"
              variants={item}
              onClick={() => go('shops')}
              className="group flex min-w-[130px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-outline-variant p-6 transition-all hover:border-primary/40 hover:bg-white hover:text-primary"
            >
              <PlusCircle
                size={32}
                className="mb-2 text-outline group-hover:text-primary"
              />
              <span className="font-display text-[11px] font-bold uppercase tracking-widest text-outline group-hover:text-primary">
                Thêm shop
              </span>
            </motion.button>
          </div>

        </div>
      </section>

      <section>
        <h2 className="mb-5 font-display text-xl font-bold sm:mb-6">
          Trạng thái &amp; Cảnh báo gần đây
        </h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <motion.div
            variants={item}
            className="flex h-full flex-col rounded-3xl border border-outline-variant bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between sm:mb-8">
              <h4 className="font-display text-lg font-bold text-primary">
                Đồng bộ hệ thống
              </h4>
              <RefreshCcw className="size-5 animate-spin text-outline [animation-duration:3s]" />
            </div>
            <div className="flex flex-1 flex-col gap-3">
              {syncRows.map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between rounded-2xl border border-outline-variant/30 bg-surface p-4"
                >
                  <span className="text-sm font-medium">{s.label}</span>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
            <p className="mt-6 border-t border-outline-variant/20 pt-4 font-mono text-[11px] text-outline">
              Lần cuối đồng bộ: 14:32 - 24/05/2024
            </p>
          </motion.div>

          <motion.div
            variants={item}
            className="relative overflow-hidden rounded-3xl border border-outline-variant border-l-8 border-l-primary bg-white p-6 shadow-sm sm:col-span-2 sm:p-8"
          >
            <div className="pointer-events-none absolute right-0 top-0 p-8 opacity-5 transition-transform duration-700 group-hover:scale-110">
              <div className="size-32 rounded-full bg-primary blur-2xl" />
            </div>

            <div className="relative z-10 flex h-full flex-col">
              <h4 className="mb-6 flex items-center gap-2 font-display text-lg font-bold text-primary sm:mb-8">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Info size={20} className="text-primary" />
                </div>
                Cảnh báo AI &amp; Tin nhắn gần đây
              </h4>

              <div className="flex flex-1 flex-col gap-5 sm:gap-6">
                {jobId && alerts.length > 0 ? (
                  alerts.slice(0, 3).map((a) => {
                    const sev = String(a.level).toUpperCase();
                    const box =
                      sev === 'WARNING'
                        ? 'bg-red-100 text-red-600'
                        : sev === 'CONFIRM'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-primary/10 text-primary';
                    return (
                      <button
                        key={`${a.code}-${a.message}`}
                        type="button"
                        onClick={() => openExplain(a.code)}
                        className="group flex w-full cursor-pointer gap-4 rounded-2xl border border-transparent p-4 text-left transition-all hover:border-outline-variant/30 hover:bg-surface"
                      >
                        <div
                          className={`flex size-12 shrink-0 items-center justify-center rounded-2xl transition-transform group-hover:scale-105 ${box}`}
                        >
                          <AlertTriangle size={24} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
                            <p className="font-mono text-[10px] font-bold text-outline">
                              {a.code}
                            </p>
                            <span className="text-[10px] font-bold uppercase text-outline">
                              {a.level}
                            </span>
                          </div>
                          <p className="text-sm font-semibold leading-relaxed text-on-surface">
                            {a.message}
                          </p>
                          <p className="mt-1 text-xs font-bold text-primary">
                            Xem giải thích chi tiết →
                          </p>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <>
                    <div className="group flex gap-4 rounded-2xl border border-dashed border-outline-variant/60 p-4 text-left">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface-container text-outline">
                        <Info size={24} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-on-surface">
                          {jobId ? 'Chưa có cảnh báo từ phiên gần nhất' : 'Chưa có phiên tính thuế hoàn tất'}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-outline">
                          Tải CSV và chứng từ tại mục Upload, chờ xử lý xong để xem cảnh báo thực tế
                          và mở giải thích / chỉnh sửa số liệu.
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-6 sm:mt-8">
                <button
                  type="button"
                  onClick={() => go('reports')}
                  className="group/btn flex items-center gap-2 text-sm font-bold text-primary"
                >
                  Báo cáo tháng &amp; danh sách cảnh báo đầy đủ
                  <ArrowRight className="transition-transform group-hover/btn:translate-x-2" size={18} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
      <ExplainTaxModal
        open={explainOpen}
        onClose={() => setExplainOpen(false)}
        jobId={jobId}
        highlightCode={explainCode}
        onSuaDuLieu={() => setCorrectionOpen(true)}
      />
      <CorrectionModal
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        jobId={jobId}
        onSuccess={() => void refetchTax()}
      />
    </motion.div>
  );
}
