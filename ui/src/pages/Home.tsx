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

// ── Mock data (demo preview) ─────────────────────────────────────────────

const MOCK_TREND = [
  { period: 'T10/25', revenue: 180_000_000, tax: 7_200_000 },
  { period: 'T11/25', revenue: 240_000_000, tax: 9_600_000 },
  { period: 'T12/25', revenue: 310_000_000, tax: 12_400_000 },
  { period: 'T01/26', revenue: 275_000_000, tax: 11_000_000 },
  { period: 'T02/26', revenue: 330_000_000, tax: 13_200_000 },
  { period: 'T03/26', revenue: 420_000_000, tax: 16_800_000 },
];

const MOCK_TAX = {
  gtgt: 14_700_000,
  tncn: 4_200_000,
  withheldGtgt: 5_000_000,
  withheldTncn: 0,
};

const MOCK_MULTI_REVENUE = [
  { name: 'Shopee', revenue: 420_000_000, tax: 16_800_000 },
  { name: 'TikTok Shop', revenue: 310_000_000, tax: 12_400_000 },
  { name: 'Lazada', revenue: 190_000_000, tax: 7_600_000 },
];

const MOCK_SCORES = [
  { name: 'Shopee', score: 85, alertCount: 0 },
  { name: 'TikTok Shop', score: 63, alertCount: 2 },
  { name: 'Lazada', score: 42, alertCount: 4 },
];

const MOCK_ALERTS = [
  { code: 'ABOVE_THRESHOLD', level: 'WARNING', message: 'Doanh thu quy đổi năm vượt ngưỡng 500 triệu VND. Cần kê khai thuế.' },
  { code: 'HIGH_REFUND_RATIO', level: 'INFO', message: 'Tỷ lệ hoàn trả cao bất thường (>15%). Kiểm tra lại dữ liệu sàn.' },
];

// ── Home ─────────────────────────────────────────────────────────────────────

export default function Home({ onNavigate, currentUser }: HomeProps) {
  const go = (id: string) => onNavigate?.(id);

  const [useMock, setUseMock] = useState(false);
  const [mockMode, setMockMode] = useState<'A' | 'B'>('A');
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [summary, setSummary] = useState<ComplianceSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void getHealth()
      .then(() => setApiOk(true))
      .catch(() => setApiOk(false));
    Promise.allSettled([
      getStores(currentUser?.id).then((d) => setStores(d.stores)),
      getComplianceSummary(currentUser?.id).then((d) => setSummary(d)),
    ]).finally(() => setLoading(false));
  }, [currentUser?.id]);

  // ── Derived data ────────────────────────────────────────────────────────

  const latest = summary?.latest_estimation ?? {};
  const detail =
    latest.calculation_detail && typeof latest.calculation_detail === 'object'
      ? (latest.calculation_detail as Record<string, unknown>)
      : {};
  const rawAlerts = Array.isArray(detail.alerts)
    ? (detail.alerts as Array<{ code?: string; level?: string; message?: string }>)
    : [];

  const hasRealData = Boolean(summary?.has_data) || stores.length > 0;
  // showMock is always allowed — demo can overlay even when real data exists
  const showMock = useMock;
  const isMultiShop = showMock ? mockMode === 'B' : stores.length >= 2;

  const mockRevenue = mockMode === 'B'
    ? MOCK_MULTI_REVENUE.reduce((sum, row) => sum + row.revenue, 0)
    : MOCK_TREND[MOCK_TREND.length - 1].revenue;
  const mockPayableTax = mockMode === 'B'
    ? MOCK_MULTI_REVENUE.reduce((sum, row) => sum + row.tax, 0)
    : MOCK_TAX.gtgt + MOCK_TAX.tncn;
  const mockComplianceScore = mockMode === 'B'
    ? Math.round(MOCK_SCORES.reduce((sum, row) => sum + row.score, 0) / Math.max(MOCK_SCORES.length, 1))
    : 72;
  const mockAlertsCount = mockMode === 'B'
    ? MOCK_SCORES.reduce((sum, row) => sum + row.alertCount, 0)
    : MOCK_ALERTS.length;

  const totalRevenue = showMock
    ? mockRevenue
    : Number(summary?.total_revenue ?? latest.total_revenue ?? 0) || 0;
  const payableTax = showMock
    ? mockPayableTax
    : Number(summary?.payable_tax ?? latest.payable_tax ?? 0) || 0;
  const hasDbTax = showMock || Boolean(summary?.has_data);
  const complianceScore = showMock ? mockComplianceScore : (summary?.score ?? null);
  const scoreLabel = showMock
    ? (mockMode === 'B' ? 'Điểm trung bình các shop (Demo)' : 'Cần theo dõi (Demo)')
    : (summary?.label ?? '');
  const alerts = showMock ? MOCK_ALERTS : rawAlerts;
  const alertsCount = showMock ? mockAlertsCount : (summary?.alerts_count ?? 0);

  // Trend data for Mode A
  const trendData = useMemo(() => {
    if (showMock && mockMode === 'A') return MOCK_TREND;
    if (!summary?.trend || summary.trend.length < 2) return null;
    return summary.trend.map((t) => ({
      period: t.period ?? '',
      revenue: Number(t.total_revenue ?? 0),
      tax: Number(t.payable_tax ?? 0),
    }));
  }, [summary, showMock, mockMode]);

  // Tax detail for Mode A
  const taxDetail = useMemo(() => {
    if (showMock && mockMode === 'A') return MOCK_TAX;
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
  }, [detail, showMock, mockMode]);

  // Mode B shop comparison data
  const shopCompareData = useMemo(() => {
    if (showMock && mockMode === 'B') return MOCK_MULTI_REVENUE;
    if (stores.length < 2) return null;
    const rows = stores.map((s) => {
      const report = s.latest_report as Record<string, unknown> | null | undefined;
      return {
        name: s.store_name?.trim() || s.store_code || 'Shop',
        revenue: Number(report?.net_revenue ?? report?.taxable_revenue ?? 0),
        tax: Number(report?.payable_tax ?? 0),
      };
    });
    return rows.some((r) => r.revenue > 0) ? rows : null;
  }, [stores, showMock, mockMode]);

  const shopScoreData = useMemo(() => {
    if (showMock && mockMode === 'B') return MOCK_SCORES;
    if (stores.length < 2) return null;
    const rows = stores.map((s) => ({
      name: s.store_name?.trim() || s.store_code || 'Shop',
      score: Number((s as unknown as Record<string, unknown>).compliance_score ?? 0),
      alertCount: Number((s as unknown as Record<string, unknown>).alerts_count ?? 0),
    }));
    return rows.some((r) => r.score > 0) ? rows : null;
  }, [stores, showMock, mockMode]);

  const latestPeriod = showMock
    ? 'T03/26'
    : summary?.trend?.length
      ? summary.trend[summary.trend.length - 1]?.period
      : null;

  // ── KPI cards ──────────────────────────────────────────────────────────

  const kpiCards = [
    {
      label: 'Doanh thu hiện tại',
      value: hasDbTax ? formatVnd(totalRevenue) : '—',
      note: hasDbTax
        ? isMultiShop
          ? 'Tổng của các shop đang theo dõi'
          : (latestPeriod ? `Kỳ ${latestPeriod}` : '')
        : 'Chưa có dữ liệu',
      accent: false,
    },
    {
      label: 'Thuế ước tính',
      value: hasDbTax ? formatVnd(payableTax) : '—',
      note: isMultiShop ? 'Tổng GTGT + TNCN của các shop' : 'GTGT + TNCN preview',
      accent: false,
    },
    {
      label: isMultiShop ? 'Shop rủi ro nhất' : 'Điểm tuân thủ',
      value: isMultiShop
        ? (shopScoreData
            ? shopScoreData.sort((a, b) => a.score - b.score)[0].score < 80
              ? shopScoreData.sort((a, b) => a.score - b.score)[0].name
              : 'Tất cả an toàn'
            : '—')
        : complianceScore != null ? `${complianceScore}/100` : '—',
      note: isMultiShop
        ? (shopScoreData
            ? shopScoreData.sort((a, b) => a.score - b.score)[0].score < 80
              ? `${shopScoreData.sort((a, b) => a.score - b.score)[0].score}/100 điểm`
              : 'Các shop đều ≥ 80đ'
            : '')
        : scoreLabel,
      accent: isMultiShop
        ? (shopScoreData
            ? shopScoreData.sort((a, b) => a.score - b.score)[0].score < 60
            : false)
        : false,
    },
    {
      label: 'Cảnh báo',
      value: hasDbTax ? String(alertsCount) : '—',
      note:
        alertsCount > 0
          ? 'Cần xem xét'
          : hasDbTax
            ? 'Không có vấn đề'
            : '',
      accent: alertsCount > 0,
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

        {/* Demo banner — always available, hidden while loading */}
        {!loading && (
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${
            showMock
              ? 'border-amber-300 bg-amber-50'
              : 'border-outline-variant/60 bg-surface'
          }`}>
            <div className="flex items-center gap-2">
              <span className="text-base">{showMock ? '🧪' : '📊'}</span>
              <div>
                <p className="text-xs font-bold text-on-surface">
                  {showMock
                    ? 'Đang xem dữ liệu demo — không phải số liệu thực của bạn'
                    : hasRealData
                      ? 'Đang hiển thị dữ liệu thực từ hệ thống'
                      : 'Chưa có dữ liệu — thêm shop và tải CSV để bắt đầu'}
                </p>
                <p className="text-[11px] text-outline">
                  {showMock ? 'Tắt demo để xem trạng thái thực' : 'Bật demo để xem trước giao diện khi có dữ liệu'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {showMock && (
                <>
                  <span className="text-[11px] font-bold text-amber-700">Chế độ:</span>
                  <button
                    type="button"
                    onClick={() => setMockMode('A')}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                      mockMode === 'A' ? 'bg-primary text-white' : 'bg-white border border-outline-variant text-outline hover:border-primary hover:text-primary'
                    }`}
                  >
                    1 Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setMockMode('B')}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                      mockMode === 'B' ? 'bg-primary text-white' : 'bg-white border border-outline-variant text-outline hover:border-primary hover:text-primary'
                    }`}
                  >
                    Đa Shop
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setUseMock((v) => !v)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  showMock
                    ? 'bg-amber-200 text-amber-800 hover:bg-amber-300'
                    : 'bg-surface-container border border-outline-variant text-outline hover:border-primary hover:text-primary'
                }`}
              >
                {showMock ? 'Tắt Demo' : 'Xem Demo'}
              </button>
            </div>
          </div>
        )}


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
        {stores.length === 0 && !loading && (
          <div className="space-y-5 rounded-2xl border-2 border-dashed border-outline-variant p-6 text-center">
            <div className="flex flex-col items-center gap-3">
              <Store size={36} className="text-outline/40" />
              <p className="font-display font-bold text-on-surface">Bắt đầu với 3 bước đơn giản</p>
              <p className="max-w-xl text-sm text-outline">
                Thêm cửa hàng, tải dữ liệu và xem kết quả để theo dõi tình trạng hồ sơ ngay trên hệ thống.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { step: 'Bước 1', title: 'Thêm cửa hàng', sub: 'Khai báo shop bạn muốn theo dõi', target: 'shops' },
                { step: 'Bước 2', title: 'Tải dữ liệu', sub: 'Tải CSV và chứng từ', target: 'upload' },
                { step: 'Bước 3', title: 'Xem kết quả', sub: 'Mở Lịch sử hoặc Tuân thủ', target: 'history' },
              ].map((item) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => go(item.target)}
                  className="rounded-xl border border-outline-variant bg-white p-4 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">{item.step}</p>
                  <p className="mt-1 text-sm font-semibold text-on-surface">{item.title}</p>
                  <p className="mt-1 text-xs text-outline">{item.sub}</p>
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <Button
                type="button"
                variant="primary"
                size="md"
                className="mt-1 gap-2"
                onClick={() => go('shops')}
              >
                <PlusCircle size={16} /> Thêm cửa hàng đầu tiên
              </Button>
            </div>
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
