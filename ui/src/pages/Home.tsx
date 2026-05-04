import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  FileText,
  HelpCircle,
  Info,
  PlusCircle,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { getComplianceSummary, getHealth, getStores } from '../api/client';
import type { AuthUser, ComplianceSummaryResponse, StoreSummary } from '../api/types';
import { formatVnd } from '../lib/format';
import TrendChart from '../components/charts/TrendChart';
import TaxPreviewChart from '../components/charts/TaxPreviewChart';
import MultiShopCompareChart from '../components/charts/MultiShopCompareChart';
import ComplianceScoreChart from '../components/charts/ComplianceScoreChart';

// ── Sidebar data ─────────────────────────────────────────────────────────────

const UTILITIES = [
  {
    icon: BookOpen,
    color: 'bg-primary/10 text-primary',
    title: 'Hướng dẫn kê khai thuế',
    desc: 'Kê khai và nộp thuế quý I/2026',
  },
  {
    icon: HelpCircle,
    color: 'bg-amber-100 text-amber-600',
    title: 'Hỏi & Đáp tuân thủ',
    desc: 'Câu hỏi về TMĐT & thuế TNCN',
  },
];

const UPDATES = [
  {
    tag: 'Mới',
    tagColor: 'bg-primary text-white',
    date: '03/05/2026',
    title: 'Ra mắt đối soát tự động CSV x chứng từ',
  },
  {
    tag: 'Mới',
    tagColor: 'bg-primary text-white',
    date: '25/04/2026',
    title: 'Hỗ trợ thêm TikTok Shop & Lazada',
  },
  {
    tag: 'Cải tiến',
    tagColor: 'bg-emerald-100 text-emerald-700',
    date: '20/04/2026',
    title: 'Cải thiện độ chính xác phát hiện lệch dữ liệu',
  },
];

const ACTIVITY = [
  { actor: 'Scaify', action: 'Khởi tạo hồ sơ tài khoản', time: '03/05 10:00' },
  { actor: 'Scaify', action: 'Kích hoạt module đối soát', time: '03/05 10:01' },
  { actor: 'Scaify', action: 'Cập nhật bộ luật thuế 2026', time: '02/05 08:30' },
];

// ── Types ────────────────────────────────────────────────────────────────────

type HomeProps = {
  onNavigate?: (id: string) => void;
  currentUser?: AuthUser | null;
};

// ── Empty state ──────────────────────────────────────────────────────────────

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-outline-variant/60 bg-white text-center">
      <Info size={28} className="text-outline/40" />
      <p className="max-w-xs text-sm text-outline">{message}</p>
    </div>
  );
}

// ── Home ─────────────────────────────────────────────────────────────────────

export default function Home({ onNavigate, currentUser }: HomeProps) {
  const go = (id: string) => onNavigate?.(id);

  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [summary, setSummary] = useState<ComplianceSummaryResponse | null>(null);

  useEffect(() => {
    void getHealth()
      .then(() => setApiOk(true))
      .catch(() => setApiOk(false));
    void getStores(currentUser?.id)
      .then((d) => setStores(d.stores))
      .catch(() => setStores([]));
    void getComplianceSummary(currentUser?.id)
      .then((d) => setSummary(d))
      .catch(() => setSummary(null));
  }, [currentUser?.id]);

  // ── Derived data ────────────────────────────────────────────────────────

  const latest = summary?.latest_estimation ?? {};
  const detail =
    latest.calculation_detail && typeof latest.calculation_detail === 'object'
      ? (latest.calculation_detail as Record<string, unknown>)
      : {};
  const alerts = Array.isArray(detail.alerts)
    ? (detail.alerts as Array<{ code?: string; level?: string; message?: string }>)
    : [];

  const totalRevenue = Number(summary?.total_revenue ?? latest.total_revenue ?? 0) || 0;
  const payableTax = Number(summary?.payable_tax ?? latest.payable_tax ?? 0) || 0;
  const hasDbTax = Boolean(summary?.has_data);
  const complianceScore = summary?.score ?? null;
  const scoreLabel = summary?.label ?? '';

  // Trend data for Mode A
  const trendData = useMemo(() => {
    if (!summary?.trend || summary.trend.length < 2) return null;
    return summary.trend.map((t) => ({
      period: t.period ?? '',
      revenue: Number(t.total_revenue ?? 0),
      tax: Number(t.payable_tax ?? 0),
    }));
  }, [summary]);

  // Tax detail for Mode A
  const taxDetail = useMemo(() => {
    const tr = (detail.tax_result ?? detail) as Record<string, unknown>;
    const gtgt = Number(tr.gtgt_due ?? 0);
    const tncn = Number(tr.tncn_due ?? 0);
    if (gtgt === 0 && tncn === 0) return null;
    return {
      gtgt,
      tncn,
      withheldGtgt: Number(tr.tax_withheld_gtgt ?? 0),
      withheldTncn: Number(tr.tax_withheld_tncn ?? 0),
    };
  }, [detail]);

  // Mode B shop comparison data
  const shopCompareData = useMemo(() => {
    if (stores.length < 2) return null;
    const rows = stores.map((s) => {
      const report = s.latest_report as Record<string, unknown> | null | undefined;
      return {
        name: s.store_name?.trim() || s.store_code || 'Shop',
        revenue: Number(report?.net_revenue ?? report?.taxable_revenue ?? 0),
        tax: Number(report?.payable_tax ?? 0),
      };
    });
    // Only show if at least one shop has data
    return rows.some((r) => r.revenue > 0) ? rows : null;
  }, [stores]);

  const shopScoreData = useMemo(() => {
    if (stores.length < 2) return null;
    const rows = stores.map((s) => ({
      name: s.store_name?.trim() || s.store_code || 'Shop',
      score: Number((s as unknown as Record<string, unknown>).compliance_score ?? 0),
      alertCount: Number((s as unknown as Record<string, unknown>).alerts_count ?? 0),
    }));
    return rows.some((r) => r.score > 0) ? rows : null;
  }, [stores]);

  const latestPeriod = summary?.trend?.length
    ? summary.trend[summary.trend.length - 1]?.period
    : null;

  const isMultiShop = stores.length >= 2;

  // ── KPI cards ──────────────────────────────────────────────────────────

  const kpiCards = [
    {
      label: 'Doanh thu hiện tại',
      value: hasDbTax ? formatVnd(totalRevenue) : '—',
      note: hasDbTax ? (latestPeriod ? `Kỳ ${latestPeriod}` : '') : 'Chưa có dữ liệu',
      accent: false,
    },
    {
      label: 'Thuế ước tính',
      value: hasDbTax ? formatVnd(payableTax) : '—',
      note: 'GTGT + TNCN preview',
      accent: false,
    },
    {
      label: 'Điểm tuân thủ',
      value: complianceScore != null ? `${complianceScore}/100` : '—',
      note: scoreLabel,
      accent: false,
    },
    {
      label: 'Cảnh báo',
      value: hasDbTax ? String(summary?.alerts_count ?? 0) : '—',
      note:
        (summary?.alerts_count ?? 0) > 0
          ? 'Cần xem xét'
          : hasDbTax
            ? 'Không có vấn đề'
            : '',
      accent: (summary?.alerts_count ?? 0) > 0,
    },
  ];

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-start gap-6 xl:gap-8"
    >
      {/* ── Main content ── */}
      <div className="min-w-0 flex-1 space-y-8">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
              Chào mừng, {currentUser?.full_name ?? 'bạn'}
            </h1>
            <p className="mt-1 text-sm text-outline">
              {isMultiShop
                ? `Đang quản lý ${stores.length} cửa hàng — so sánh và theo dõi song song.`
                : stores.length === 1
                  ? `${stores[0].store_name ?? 'Shop'} — xem xu hướng và kiểm soát thuế.`
                  : 'Thêm cửa hàng để bắt đầu đối soát và theo dõi tuân thủ.'}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="primary"
              size="md"
              className="gap-2 shadow-md shadow-primary/15"
              onClick={() => go('upload')}
            >
              <ClipboardCheck size={16} />
              Đối soát ngay
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              className="gap-2"
              onClick={() => go('reports')}
            >
              <FileText size={16} />
              Báo cáo
            </Button>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpiCards.map((card) => (
            <div
              key={card.label}
              className={`rounded-2xl border p-4 shadow-sm ${
                card.accent
                  ? 'border-red-200 bg-red-50'
                  : 'border-outline-variant bg-white'
              }`}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-outline">
                {card.label}
              </p>
              <p
                className={`mt-2 font-display text-xl font-bold sm:text-2xl ${
                  card.accent ? 'text-red-600' : 'text-primary'
                }`}
              >
                {card.value}
              </p>
              {card.note && (
                <p className="mt-1 text-[11px] text-outline">{card.note}</p>
              )}
            </div>
          ))}
        </div>

        {/* ── Mode A: Single shop ── */}
        {!isMultiShop && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-on-surface">
                Phân tích cửa hàng
              </h2>
              {stores.length === 0 && (
                <button
                  type="button"
                  onClick={() => go('shops')}
                  className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  <PlusCircle size={13} /> Thêm shop
                </button>
              )}
            </div>

            {trendData ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <TrendChart data={trendData} />
                {taxDetail ? (
                  <TaxPreviewChart {...taxDetail} />
                ) : (
                  <EmptyChart message="Chưa có dữ liệu tax preview. Hãy tải CSV và chạy đối soát." />
                )}
              </div>
            ) : (
              <EmptyChart message="Chưa có dữ liệu trend (cần ít nhất 2 kỳ). Tải dữ liệu để xem biểu đồ." />
            )}
          </section>
        )}

        {/* ── Mode B: Multi-shop ── */}
        {isMultiShop && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-on-surface">
                Doanh thu theo cửa hàng
              </h2>
              {latestPeriod && (
                <span className="rounded-full border border-outline-variant/60 px-2.5 py-0.5 text-[11px] font-medium text-outline">
                  Kỳ gần nhất: {latestPeriod}
                </span>
              )}
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {shopCompareData ? (
                <MultiShopCompareChart data={shopCompareData} period={latestPeriod ?? undefined} />
              ) : (
                <EmptyChart message="Chưa có dữ liệu doanh thu để so sánh giữa các shop." />
              )}
              {shopScoreData ? (
                <ComplianceScoreChart data={shopScoreData} />
              ) : (
                <EmptyChart message="Chưa có điểm tuân thủ để so sánh. Hãy chạy đối soát cho từng shop." />
              )}
            </div>

            {/* Summary table */}
            {shopCompareData && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-outline-variant/40 bg-surface text-left">
                      <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-outline">Cửa hàng</th>
                      <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-outline">Doanh thu</th>
                      <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-outline">Thuế ước tính</th>
                      <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-outline">Điểm tuân thủ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shopCompareData.map((row, i) => {
                      const score = shopScoreData?.[i]?.score;
                      return (
                        <tr key={row.name} className="border-b border-outline-variant/20 last:border-0 hover:bg-surface/60">
                          <td className="px-4 py-3 font-semibold text-on-surface">{row.name}</td>
                          <td className="px-4 py-3 text-right font-mono text-primary">
                            {row.revenue > 0 ? formatVnd(row.revenue) : '—'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-outline">
                            {row.tax > 0 ? formatVnd(row.tax) : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {score != null && score > 0 ? (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  score >= 80
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : score >= 60
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-red-100 text-red-600'
                                }`}
                              >
                                {score}/100
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ── Alerts section ── */}
        {alerts.length > 0 && (
          <section>
            <h2 className="mb-3 font-display text-base font-bold text-on-surface">
              Cảnh báo cần xử lý
            </h2>
            <div className="space-y-2">
              {alerts.slice(0, 4).map((alert) => (
                <div
                  key={`${alert.code}-${alert.message}`}
                  className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-3.5"
                >
                  <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-500" />
                  <div className="min-w-0">
                    <p className="font-mono text-[9px] font-bold text-red-400">{alert.code}</p>
                    <p className="text-sm font-semibold text-on-surface">
                      {alert.message ?? 'Cần kiểm tra hồ sơ'}
                    </p>
                  </div>
                  <StatusBadge
                    status={alert.level === 'WARNING' ? 'error' : 'processing'}
                    label={alert.level ?? ''}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Add shop CTA (no shops) ── */}
        {stores.length === 0 && apiOk && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-outline-variant py-12 text-center">
            <Store size={36} className="text-outline/40" />
            <p className="font-display font-bold text-on-surface">Chưa có cửa hàng</p>
            <p className="max-w-xs text-sm text-outline">
              Thêm cửa hàng để bắt đầu tải dữ liệu, đối soát và theo dõi tuân thủ.
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              className="mt-2 gap-2"
              onClick={() => go('shops')}
            >
              <PlusCircle size={16} /> Thêm cửa hàng đầu tiên
            </Button>
          </div>
        )}
      </div>

      {/* ── Right sidebar ── */}
      <aside className="hidden xl:flex w-72 shrink-0 flex-col gap-4 sticky top-4">

        {/* Tiện ích */}
        <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-display text-sm font-bold text-on-surface">Tiện ích</h3>
          <div className="space-y-2">
            {UTILITIES.map((u) => (
              <button
                key={u.title}
                type="button"
                className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-surface"
              >
                <div className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${u.color}`}>
                  <u.icon size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-on-surface">{u.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-outline">{u.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Scaify Update */}
        <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-on-surface">Scaify Update</h3>
            <ChevronRight size={14} className="text-outline" />
          </div>
          <div className="space-y-3">
            {UPDATES.map((u) => (
              <button
                key={u.title}
                type="button"
                className="block w-full rounded-xl p-2 text-left transition-colors hover:bg-surface"
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${u.tagColor}`}>
                    {u.tag}
                  </span>
                  <span className="text-[10px] text-outline">{u.date}</span>
                </div>
                <p className="text-xs font-semibold leading-snug text-on-surface">{u.title}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Nhật ký hoạt động */}
        <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-on-surface">Nhật ký hoạt động</h3>
            <ChevronRight size={14} className="text-outline" />
          </div>
          <div className="space-y-3">
            {ACTIVITY.map((a, i) => (
              <div key={i} className="flex gap-2">
                <div className="mt-1.5 flex flex-col items-center">
                  <span className="size-2 rounded-full bg-primary" />
                  {i < ACTIVITY.length - 1 && (
                    <span className="mt-1 w-px flex-1 bg-outline-variant/40" />
                  )}
                </div>
                <div className="min-w-0 pb-2">
                  <p className="text-xs text-on-surface">
                    <span className="font-bold text-primary">{a.actor}</span> {a.action}
                  </p>
                  <p className="mt-0.5 text-[10px] text-outline">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </motion.div>
  );
}
