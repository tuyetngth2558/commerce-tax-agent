import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Info,
  PlusCircle,
  Sparkles,
  Store,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { getComplianceSummary, getHealth, getStores } from '../../api/client';
import type { AuthUser, ComplianceSummaryResponse, StoreSummary } from '../../api/types';
import { formatVnd } from '../../lib/format';
import TrendChart from '../../components/charts/TrendChart';
import TaxPreviewChart from '../../components/charts/TaxPreviewChart';
import MultiShopCompareChart from '../../components/charts/MultiShopCompareChart';
import ComplianceScoreChart from '../../components/charts/ComplianceScoreChart';

// ── Sidebar data ─────────────────────────────────────────────────────────────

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
  onNavigate?: (id: string, search?: string) => void;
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

function persistActiveStore(id: string) {
  try {
    window.localStorage.setItem('scaify_active_store_id', id);
  } catch {
    /* ignore */
  }
}

function storeIdSearchParam(id: string) {
  return `store_id=${encodeURIComponent(id)}`;
}

export default function Home({ onNavigate, currentUser }: HomeProps) {
  const go = useCallback((id: string, search?: string) => onNavigate?.(id, search), [onNavigate]);

  const [useMock, setUseMock] = useState(false);
  const [mockMode, setMockMode] = useState<'A' | 'B'>('A');
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [summary, setSummary] = useState<ComplianceSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);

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

  const mockComplianceScore = mockMode === 'B'
    ? Math.round(MOCK_SCORES.reduce((sum, row) => sum + row.score, 0) / Math.max(MOCK_SCORES.length, 1))
    : 72;

  const hasDbTax = showMock || Boolean(summary?.has_data);
  const complianceScore = showMock ? mockComplianceScore : (summary?.score ?? null);
  const alerts = showMock ? MOCK_ALERTS : rawAlerts;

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
      const est = s.latest_estimation as Record<string, unknown> | null | undefined;
      return {
        name: s.store_name?.trim() || s.store_code || 'Shop',
        revenue: Number(
          est?.total_revenue ??
            report?.net_revenue ??
            report?.taxable_revenue ??
            0
        ),
        tax: Number(est?.payable_tax ?? 0),
      };
    });
    return rows.some((r) => r.revenue > 0) ? rows : null;
  }, [stores, showMock, mockMode]);

  /** Một shop thật hoặc demo 1-shop: dòng tóm tắt dưới biểu đồ */
  const singleShopSummaryRow = useMemo(() => {
    if (isMultiShop) return null;
    if (showMock && mockMode === 'A') {
      return {
        name: stores[0]?.store_name?.trim() || stores[0]?.store_code || 'Shop (demo)',
        revenue: MOCK_TREND[MOCK_TREND.length - 1]?.revenue ?? 0,
      };
    }
    if (stores.length !== 1) return null;
    const s = stores[0];
    const report = s.latest_report as Record<string, unknown> | null | undefined;
    const est = s.latest_estimation as Record<string, unknown> | null | undefined;
    const name = s.store_name?.trim() || s.store_code || 'Shop';
    const revenue = Number(
      est?.total_revenue ?? report?.net_revenue ?? report?.taxable_revenue ?? 0
    );
    return { name, revenue };
  }, [isMultiShop, showMock, mockMode, stores]);

  function extractStoreComplianceScore(est: Record<string, unknown> | null | undefined): number {
    if (!est) return 0;
    const cd = est.calculation_detail as Record<string, unknown> | null | undefined;
    const dash = (cd?.dashboard ?? {}) as Record<string, unknown>;
    const v = Number(dash?.compliance_score ?? 0);
    return Number.isFinite(v) ? v : 0;
  }

  function extractStoreAlertsCount(est: Record<string, unknown> | null | undefined): number {
    if (!est) return 0;
    const cd = est.calculation_detail as Record<string, unknown> | null | undefined;
    const dash = (cd?.dashboard ?? {}) as Record<string, unknown>;
    const fromDash = Number(dash?.alerts_count ?? 0);
    if (Number.isFinite(fromDash) && fromDash > 0) return fromDash;
    const alerts = cd?.alerts;
    return Array.isArray(alerts) ? alerts.length : 0;
  }

  const shopScoreData = useMemo(() => {
    if (showMock && mockMode === 'B') return MOCK_SCORES;
    if (stores.length < 2) return null;
    const rows = stores.map((s) => {
      const est = s.latest_estimation as Record<string, unknown> | null | undefined;
      return {
        name: s.store_name?.trim() || s.store_code || 'Shop',
        score: extractStoreComplianceScore(est),
        alertCount: extractStoreAlertsCount(est),
      };
    });
    return rows.some((r) => r.score > 0) ? rows : null;
  }, [stores, showMock, mockMode]);

  const shopScoreSortedAsc = useMemo(() => {
    if (!shopScoreData?.length) return null;
    return [...shopScoreData].sort((a, b) => a.score - b.score);
  }, [shopScoreData]);

  const shopScoreByName = useMemo(() => {
    const m = new Map<string, { score: number; alertCount: number }>();
    (shopScoreData ?? []).forEach((r) => m.set(r.name, { score: r.score, alertCount: r.alertCount }));
    return m;
  }, [shopScoreData]);

  const riskiestShop = shopScoreSortedAsc?.[0] ?? null;

  const storeIdByDisplayName = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of stores) {
      const label = s.store_name?.trim() || s.store_code || 'Shop';
      if (s.id) m.set(label, s.id);
    }
    return m;
  }, [stores]);

  const primaryStoreId = stores.length === 1 && stores[0]?.id ? stores[0].id : null;

  const handleQuickUpload = useCallback(() => {
    setQuickActionsOpen(false);
    if (stores.length === 0) go('shops');
    else if (primaryStoreId) {
      persistActiveStore(primaryStoreId);
      go('upload', storeIdSearchParam(primaryStoreId));
    } else go('upload');
  }, [go, primaryStoreId, stores.length]);

  const handleQuickReports = useCallback(() => {
    setQuickActionsOpen(false);
    go('reports', primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined);
  }, [go, primaryStoreId]);

  const handleQuickYearEnd = useCallback(() => {
    setQuickActionsOpen(false);
    go('yearend', primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined);
  }, [go, primaryStoreId]);

  const goUploadForShopName = useCallback(
    (name: string) => {
      const id = storeIdByDisplayName.get(name);
      if (id) {
        persistActiveStore(id);
        go('upload', storeIdSearchParam(id));
      } else go('upload');
    },
    [go, storeIdByDisplayName]
  );

  const goComplianceForShopName = useCallback(
    (name: string) => {
      const id = storeIdByDisplayName.get(name);
      if (id) {
        persistActiveStore(id);
        go('compliance', storeIdSearchParam(id));
      } else go('compliance');
    },
    [go, storeIdByDisplayName]
  );

  const goShopsWorkspaceForShopName = useCallback(
    (name: string) => {
      const id = storeIdByDisplayName.get(name);
      if (id) {
        persistActiveStore(id);
        go('shops', storeIdSearchParam(id));
      } else go('shops');
    },
    [go, storeIdByDisplayName]
  );

  const latestPeriod = showMock
    ? 'T03/26'
    : summary?.trend?.length
      ? summary.trend[summary.trend.length - 1]?.period
      : null;

  // ── KPI cards ──────────────────────────────────────────────────────────

  const mismatchCount = (alerts ?? []).filter((a) => String(a.code ?? '').includes('MISMATCH')).length;
  const confirmCount = (alerts ?? []).filter((a) => String(a.level ?? '').toUpperCase() === 'CONFIRM').length;
  const readinessPct =
    complianceScore != null && Number.isFinite(Number(complianceScore))
      ? Math.max(0, Math.min(100, Number(complianceScore)))
      : null;
  const readinessLabel =
    readinessPct == null
      ? 'Chưa có dữ liệu'
      : readinessPct >= 85
        ? 'Sẵn sàng kê khai'
        : readinessPct >= 70
          ? 'Cần kiểm tra'
          : 'Rủi ro dữ liệu';

  const kpiCards = useMemo(() => {
    type Card = {
      label: string;
      value: string;
      note?: string;
      accent?: boolean;
      ctaLabel: string;
      ctaTo: string;
      ctaSearch?: string;
      ctaOnClick?: () => void;
    };

    if (isMultiShop) {
      const cards: Card[] = [
        {
          label: 'Shop đang theo dõi',
          value: showMock ? (mockMode === 'B' ? '3' : '1') : String(stores.length),
          note: stores.length > 0 ? (latestPeriod ? `Kỳ gần nhất: ${latestPeriod}` : 'Đã kết nối shop') : 'Chưa có shop',
          accent: !showMock && stores.length === 0,
          ctaLabel: 'Mở danh mục shop',
          ctaTo: 'shops',
        },
        {
          label: 'Chứng từ chờ xác nhận',
          value: hasDbTax ? String(confirmCount) : '—',
          note: hasDbTax ? 'Các phiên cần bạn xác nhận lại' : 'Chưa có phiên xử lý',
          accent: confirmCount > 0,
          ctaLabel: 'Mở chứng từ',
          ctaTo: 'history',
          ctaSearch: 'filter=pending',
        },
        {
          label: 'Chênh lệch cần xử lý',
          value: hasDbTax ? String(mismatchCount) : '—',
          note: mismatchCount > 0 ? 'Có lệch giữa CSV và chứng từ' : hasDbTax ? 'Chưa phát hiện lệch lớn' : '',
          accent: mismatchCount > 0,
          ctaLabel: 'Xem chi tiết',
          ctaTo: 'compliance',
          ctaOnClick: () => {
            if (mismatchCount > 0 && riskiestShop) {
              goComplianceForShopName(riskiestShop.name);
            } else go('compliance');
          },
        },
        {
          label: 'Shop rủi ro nhất',
          value: riskiestShop?.name ?? '—',
          note: riskiestShop ? 'Cần kiểm tra trước' : 'Chạy đối soát để xếp hạng shop',
          accent: Boolean(riskiestShop && (riskiestShop.score < 70 || riskiestShop.alertCount > 0)),
          ctaLabel: 'Xem lý do',
          ctaTo: 'compliance',
          ctaOnClick: () => {
            if (riskiestShop) goComplianceForShopName(riskiestShop.name);
            else go('compliance');
          },
        },
      ];
      return cards;
    }

    const cards: Card[] = [
      {
        label: 'Shop đang theo dõi',
        value: showMock ? '1' : String(stores.length),
        note:
          stores.length === 1
            ? latestPeriod
              ? `Kỳ gần nhất: ${latestPeriod}`
              : stores[0].store_name ?? 'Đã kết nối shop'
            : stores.length > 0
              ? latestPeriod
                ? `Kỳ gần nhất: ${latestPeriod}`
                : 'Đã kết nối shop'
              : 'Chưa có shop',
        accent: !showMock && stores.length === 0,
        ctaLabel: stores.length > 0 ? 'Xem shop' : 'Thêm shop',
        ctaTo: 'shops',
        ctaSearch: primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined,
      },
      {
        label: 'Chứng từ chờ xác nhận',
        value: hasDbTax ? String(confirmCount) : '—',
        note: hasDbTax ? 'Các phiên cần bạn xác nhận lại' : 'Chưa có phiên xử lý',
        accent: confirmCount > 0,
        ctaLabel: 'Mở chứng từ',
        ctaTo: 'history',
        ctaSearch: primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined,
      },
      {
        label: 'Chênh lệch cần xử lý',
        value: hasDbTax ? String(mismatchCount) : '—',
        note: mismatchCount > 0 ? 'Có lệch giữa CSV và chứng từ' : hasDbTax ? 'Chưa phát hiện lệch lớn' : '',
        accent: mismatchCount > 0,
        ctaLabel: 'Xem lý do',
        ctaTo: 'compliance',
        ctaSearch: primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined,
      },
      {
        label: 'Mức sẵn sàng kê khai',
        value: readinessPct == null ? '—' : `${Math.round(readinessPct)}/100`,
        note: readinessLabel,
        accent: readinessPct != null && readinessPct < 70,
        ctaLabel: 'Xem hồ sơ tháng',
        ctaTo: 'reports',
        ctaSearch: primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined,
      },
    ];
    return cards;
  }, [
    isMultiShop,
    showMock,
    mockMode,
    stores,
    latestPeriod,
    hasDbTax,
    confirmCount,
    mismatchCount,
    riskiestShop,
    readinessPct,
    readinessLabel,
    primaryStoreId,
    storeIdByDisplayName,
    goUploadForShopName,
    go,
  ]);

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
                {showMock ? 'Tắt xem trước' : 'Xem trước dữ liệu đối soát'}
              </button>
            </div>
          </div>
        )}


        {/* Header — căn trên + nút đồng chiều cao; mobile xếp dọc full width */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6 xl:gap-8">
          <div className="min-w-0 flex-1 lg:max-w-2xl xl:max-w-3xl">
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-outline">
              {isMultiShop
                ? 'Trung tâm đối soát đa shop'
                : stores.length === 1
                  ? 'Kiểm soát shop'
                  : 'Trung tâm đối soát'}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold leading-tight text-balance text-on-surface sm:text-3xl">
              Chào mừng, {currentUser?.full_name ?? 'bạn'}
            </h1>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-outline">
              {isMultiShop
                ? `Đang quản lý ${showMock && mockMode === 'B' ? 3 : stores.length} shop — xem shop nào lệch, thiếu chứng từ và cần xử lý trước.`
                : stores.length === 1
                  ? `${stores[0].store_name ?? 'Shop'} — gom CSV, đọc chứng từ khấu trừ và đối soát trước khi kê khai.`
                  : 'Thêm shop và tải dữ liệu để bắt đầu đối soát.'}
            </p>
          </div>
          <div className="relative w-full shrink-0 lg:mt-0.5 lg:w-auto">
            <Button
              type="button"
              variant="primary"
              size="md"
              className="w-full gap-2 border-2 border-transparent shadow-md shadow-primary/15 sm:w-auto"
              onClick={() => setQuickActionsOpen((open) => !open)}
              aria-expanded={quickActionsOpen}
              aria-haspopup="menu"
            >
              <ClipboardCheck size={16} />
              Thao tác nhanh
              <ChevronDown
                size={16}
                className={`transition-transform ${quickActionsOpen ? 'rotate-180' : ''}`}
              />
            </Button>
            {quickActionsOpen && (
              <div
                role="menu"
                className="absolute right-0 z-30 mt-2 w-full min-w-56 overflow-hidden rounded-xl border border-outline-variant bg-white p-1 shadow-xl shadow-black/10 sm:w-64"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-display text-sm font-bold text-on-surface transition-colors hover:bg-surface hover:text-primary"
                  onClick={handleQuickUpload}
                >
                  <ClipboardCheck size={16} className="text-primary" />
                  Đối soát ngay
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-display text-sm font-bold text-on-surface transition-colors hover:bg-surface hover:text-primary"
                  onClick={handleQuickReports}
                >
                  <FileText size={16} className="text-primary" />
                  Báo cáo tháng
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-display text-sm font-bold text-on-surface transition-colors hover:bg-surface hover:text-primary"
                  onClick={handleQuickYearEnd}
                >
                  <Calendar size={16} className="text-primary" />
                  Chuẩn bị hồ sơ năm
                </button>
              </div>
            )}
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
              <button
                type="button"
                onClick={() => {
                  if (card.ctaOnClick) card.ctaOnClick();
                  else go(card.ctaTo, card.ctaSearch);
                }}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                {card.ctaLabel} <ChevronRight size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* ── Mode A: Single shop ── */}
        {!isMultiShop && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-on-surface">
                Xu hướng doanh thu &amp; đối soát chứng từ khấu trừ
              </h2>
              {showMock && (
                <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                  Demo preview
                </span>
              )}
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
                <TrendChart
                  data={trendData}
                  onChartClick={() => go('reports', primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined)}
                />
                {taxDetail ? (
                  <TaxPreviewChart
                    {...taxDetail}
                    onChartClick={() => go('compliance', primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined)}
                  />
                ) : (
                  <EmptyChart message="Chưa có dữ liệu đối soát thuế (tạm tính). Hãy tải CSV và chứng từ rồi chạy đối soát." />
                )}
              </div>
            ) : (
              <EmptyChart message="Chưa có dữ liệu trend (cần ít nhất 2 kỳ). Tải dữ liệu để xem biểu đồ." />
            )}

            {!isMultiShop && singleShopSummaryRow && (hasRealData || showMock) && (
              <div className="mt-4 overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm">
                <div className="border-b border-outline-variant/40 bg-surface px-4 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-outline">Tóm tắt shop / kỳ</p>
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="hover:bg-surface/60">
                      <td className="px-4 py-3 font-semibold text-on-surface">{singleShopSummaryRow.name}</td>
                      <td className="px-4 py-3 text-right font-mono text-primary">
                        {singleShopSummaryRow.revenue > 0 ? formatVnd(singleShopSummaryRow.revenue) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          className="text-xs font-bold text-primary hover:underline"
                          onClick={() => goUploadForShopName(singleShopSummaryRow.name)}
                        >
                          Đối soát
                        </button>
                        <span className="mx-2 text-outline">·</span>
                        <button
                          type="button"
                          className="text-xs font-bold text-primary hover:underline"
                          onClick={() => go('reports', primaryStoreId ? storeIdSearchParam(primaryStoreId) : undefined)}
                        >
                          Hồ sơ tháng
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ── Mode B: Multi-shop ── */}
        {isMultiShop && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-on-surface">
                So sánh shop &amp; mức sẵn sàng kê khai
              </h2>
              {showMock && (
                <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                  Demo preview
                </span>
              )}
              {latestPeriod && (
                <span className="rounded-full border border-outline-variant/60 px-2.5 py-0.5 text-[11px] font-medium text-outline">
                  Kỳ gần nhất: {latestPeriod}
                </span>
              )}
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {shopCompareData ? (
                <MultiShopCompareChart
                  data={shopCompareData}
                  period={latestPeriod ?? undefined}
                  onChartClick={() => go('shops')}
                />
              ) : (
                <EmptyChart message="Chưa có dữ liệu doanh thu để so sánh giữa các shop." />
              )}
              {shopScoreData ? (
                <ComplianceScoreChart data={shopScoreData} onShopBarClick={(name) => goComplianceForShopName(name)} />
              ) : (
                <EmptyChart message="Chưa có mức sẵn sàng kê khai theo shop. Hãy chạy đối soát cho từng shop." />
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
                      <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-outline">
                        Thuế (tham chiếu)
                      </th>
                      <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-outline">
                        Mức sẵn sàng
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shopCompareData.map((row) => {
                      const score = shopScoreByName.get(row.name)?.score;
                      return (
                        <tr
                          key={row.name}
                          role="button"
                          tabIndex={0}
                          className="cursor-pointer border-b border-outline-variant/20 last:border-0 hover:bg-surface/60"
                          onClick={() => goShopsWorkspaceForShopName(row.name)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              goShopsWorkspaceForShopName(row.name);
                            }
                          }}
                        >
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
                <button
                  key={`${alert.code}-${alert.message}`}
                  type="button"
                  onClick={() => {
                    if (primaryStoreId) {
                      persistActiveStore(primaryStoreId);
                      go('compliance', storeIdSearchParam(primaryStoreId));
                    } else if (isMultiShop) go('history', 'filter=pending');
                    else go('compliance');
                  }}
                  className="flex w-full items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-3.5 text-left transition-colors hover:border-red-200 hover:bg-red-50/90"
                >
                  <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-500" />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[9px] font-bold text-red-400">{alert.code}</p>
                    <p className="text-sm font-semibold text-on-surface">
                      {alert.message ?? 'Cần kiểm tra hồ sơ'}
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-primary">
                      Bấm để xem sức khỏe kiểm soát / phiên liên quan →
                    </p>
                  </div>
                  <StatusBadge
                    status={alert.level === 'WARNING' ? 'error' : 'processing'}
                    label={alert.level ?? ''}
                  />
                </button>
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
                { step: 'Bước 3', title: 'Đối soát & hồ sơ', sub: 'Xem báo cáo tháng và mức sẵn sàng', target: 'reports' },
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
        <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-outline">
          Thông tin phụ trợ
        </p>

        {/* Gợi ý từ Scaify */}
        <div className="rounded-2xl border border-primary/15 bg-gradient-to-b from-primary/5 to-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles size={18} />
            </div>
            <h3 className="font-display text-sm font-bold text-on-surface">Gợi ý từ Scaify</h3>
          </div>
          <div className="space-y-2.5 text-[11px] leading-relaxed text-on-surface">
            <p>
              <span className="font-bold text-primary">Tôi đang lệch ở đâu?</span>{' '}
              Xem cảnh báo, đối soát CSV với chứng từ khấu trừ và nhật ký kiểm toán.
            </p>
            <p>
              <span className="font-bold text-primary">Tôi cần làm gì tiếp theo?</span>{' '}
              Dùng các nút hành động trên từng thẻ và biểu đồ — mỗi thẻ dẫn tới bước xử lý cụ thể.
            </p>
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
