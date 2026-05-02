import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Info,
  PieChart,
  PlusCircle,
  RefreshCcw,
  ShoppingCart,
  Store,
  Upload,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import type { SyncStatus } from '../types/status';
import { getComplianceSummary, getHealth, getStores } from '../api/client';
import type { AuthUser, ComplianceSummaryResponse, StoreSummary } from '../api/types';
import { formatVnd } from '../lib/format';

type HomeProps = {
  onNavigate?: (id: string) => void;
  currentUser?: AuthUser | null;
};

export default function Home({ onNavigate, currentUser }: HomeProps) {
  const go = (id: string) => onNavigate?.(id);
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [summary, setSummary] = useState<ComplianceSummaryResponse | null>(null);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);

  useEffect(() => {
    void getHealth()
      .then(() => setApiOk(true))
      .catch(() => setApiOk(false));
    void getStores(currentUser?.id)
      .then((data) => setStores(data.stores))
      .catch(() => setStores([]));
    void getComplianceSummary(currentUser?.id)
      .then((data) => setSummary(data))
      .catch(() => setSummary(null));
  }, [currentUser?.id]);

  const latest = summary?.latest_estimation ?? {};
  const detail = latest.calculation_detail && typeof latest.calculation_detail === 'object'
    ? latest.calculation_detail as Record<string, unknown>
    : {};
  const alerts = Array.isArray(detail.alerts) ? detail.alerts as Array<{ code?: string; level?: string; message?: string }> : [];
  const totalRevenue = Number(summary?.total_revenue ?? latest.total_revenue ?? 0) || 0;
  const payableTax = Number(summary?.payable_tax ?? latest.payable_tax ?? 0) || 0;
  const hasDbTax = Boolean(summary?.has_data);

  const syncRows: { label: string; status: SyncStatus }[] = [
    {
      label: 'Máy chủ API',
      status: apiOk === null ? 'processing' : apiOk ? 'synced' : 'error',
    },
    {
      label: 'Cửa hàng',
      status: stores.length > 0 ? 'synced' : 'processing',
    },
    {
      label: 'Dữ liệu thuế',
      status: hasDbTax ? 'synced' : 'processing',
    },
  ];

  const platformIcon = (code?: string | null) => {
    const c = String(code ?? '').toLowerCase();
    return c.includes('shop') ? ShoppingCart : Store;
  };

  const quickActions = [
    { icon: Upload, label: 'Upload', onClick: () => go('upload') },
    { icon: PieChart, label: 'Báo cáo', onClick: () => go('reports') },
    { icon: AlertTriangle, label: 'Tuân thủ', onClick: () => go('compliance') },
    { icon: RefreshCcw, label: 'Làm mới', onClick: () => window.location.reload() },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10 sm:space-y-12">
      <section>
        <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="mb-2 font-display text-2xl font-bold text-on-surface sm:text-3xl">
              Chào mừng, {currentUser?.full_name ?? 'bạn'}
            </h1>
            <p className="text-sm leading-relaxed text-outline">
              Dashboard chỉ hiển thị dữ liệu đã có trong MongoDB.
            </p>
            {hasDbTax && (
              <p className="mt-3 text-xs text-outline sm:text-sm">
                <span className="font-semibold text-on-surface">Tổng các shop:</span>{' '}
                Doanh thu {formatVnd(totalRevenue)} - Thuế phải nộp {formatVnd(payableTax)}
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
                <span>Thao tác nhanh</span>
                <ChevronDown size={16} className={quickActionsOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
              </Button>

              <div
                role="menu"
                className={`absolute right-0 top-full z-30 mt-2 w-full min-w-[210px] rounded-xl border border-outline-variant bg-white p-2 shadow-xl shadow-primary/10 transition-all sm:w-[220px] ${
                  quickActionsOpen ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-1 opacity-0'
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

        {hasDbTax && (
          <section className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-outline">Doanh thu</p>
              <p className="mt-2 font-display text-2xl font-bold text-primary">{formatVnd(totalRevenue)}</p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-outline">Thuế phải nộp</p>
              <p className="mt-2 font-display text-2xl font-bold text-primary">{formatVnd(payableTax)}</p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-outline">Cảnh báo</p>
              <p className="mt-2 font-display text-2xl font-bold text-primary">{summary?.alerts_count ?? 0}</p>
            </div>
          </section>
        )}

        <div className="-mx-2 flex gap-4 overflow-x-auto px-2 pb-4 no-scrollbar lg:mx-0 lg:px-0">
          {stores.length > 0 ? (
            stores.map((store, index) => {
              const PlatformIcon = platformIcon(store.platform.code);
              const latestRevenue = Number(store.latest_report?.net_revenue ?? 0);

              return (
                <motion.div
                  key={store.id}
                  className={`group flex min-w-[280px] cursor-pointer flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm transition-all hover:border-primary sm:min-w-[300px] sm:p-6 ${
                    index === 0 ? 'border-2 border-primary/20' : 'border border-outline-variant'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="rounded-xl bg-primary/10 p-3 transition-colors group-hover:bg-primary group-hover:text-white">
                      <PlatformIcon size={24} className="text-primary group-hover:text-white" />
                    </div>
                    <StatusBadge status="synced" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-on-surface">
                      {store.store_name ?? 'Chưa đặt tên shop'}
                    </h3>
                    <p className="font-mono text-xs text-outline">ID: {store.store_code ?? store.id}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-surface-container pt-4">
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-secondary">
                      {store.latest_period ? `Kỳ gần nhất ${store.latest_period}` : 'Chưa có báo cáo'}
                    </span>
                    <ArrowRight size={16} className="text-outline transition-transform group-hover:translate-x-1" />
                  </div>
                  {Number.isFinite(latestRevenue) && latestRevenue > 0 && (
                    <p className="font-mono text-xs text-outline">Doanh thu thuần: {formatVnd(latestRevenue)}</p>
                  )}
                </motion.div>
              );
            })
          ) : (
            <motion.div className="flex min-w-[280px] flex-col justify-center rounded-2xl border border-dashed border-outline-variant bg-white p-6 text-sm text-outline sm:min-w-[300px]">
              Chưa có shop trong database.
            </motion.div>
          )}

          <motion.button
            type="button"
            onClick={() => go('shops')}
            className="group flex min-w-[130px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-outline-variant p-6 transition-all hover:border-primary/40 hover:bg-white hover:text-primary"
          >
            <PlusCircle size={32} className="mb-2 text-outline group-hover:text-primary" />
            <span className="font-display text-[11px] font-bold uppercase tracking-widest text-outline group-hover:text-primary">
              Thêm shop
            </span>
          </motion.button>
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-lg font-bold sm:mb-5">Trạng thái dữ liệu DB</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <motion.div className="flex h-full flex-col rounded-2xl border border-outline-variant bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between sm:mb-5">
              <h4 className="font-display text-base font-bold text-primary">Đồng bộ hệ thống</h4>
              <RefreshCcw className="size-4 text-outline" />
            </div>
            <div className="flex flex-1 flex-col gap-2.5">
              {syncRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between rounded-xl border border-outline-variant/30 bg-surface px-3 py-2.5">
                  <span className="text-xs font-medium sm:text-sm">{row.label}</span>
                  <StatusBadge status={row.status} />
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div className="relative overflow-hidden rounded-2xl border border-outline-variant border-l-4 border-l-primary bg-white p-4 shadow-sm sm:col-span-2 sm:p-5">
            <div className="relative z-10 flex h-full flex-col">
              <h4 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-primary sm:mb-5">
                <div className="rounded-lg bg-primary/10 p-1.5">
                  <Info size={17} className="text-primary" />
                </div>
                Cảnh báo từ MongoDB
              </h4>

              <div className="flex flex-1 flex-col gap-2.5 sm:gap-4">
                {alerts.length > 0 ? (
                  alerts.slice(0, 3).map((alert) => (
                    <div key={`${alert.code}-${alert.message}`} className="flex gap-3 rounded-xl border border-outline-variant/30 p-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                        <AlertTriangle size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[9px] font-bold text-outline">{alert.code ?? 'ALERT'}</p>
                        <p className="text-xs font-semibold leading-relaxed text-on-surface sm:text-sm">{alert.message ?? 'Cảnh báo từ DB'}</p>
                        <p className="mt-1 text-[11px] font-bold uppercase text-outline">{alert.level ?? 'N/A'}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex gap-3 rounded-xl border border-dashed border-outline-variant/60 p-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-container text-outline">
                      <Info size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-on-surface">
                        {hasDbTax ? 'Chưa có cảnh báo trong bản ghi DB mới nhất' : 'Chưa có dữ liệu thuế trong MongoDB'}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-outline sm:text-sm">
                        Upload file và đợi backend lưu kết quả vào MongoDB để hiển thị tại đây.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </motion.div>
  );
}
