import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileText,
  History,
  Pencil,
  Send,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge, StatusBadge } from '../components/ui/Badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';
import { formatNumberVi, formatVnd } from '../lib/format';
import { alertLevelToSync } from '../lib/jobStatus';
import { getComplianceSummary, reportDownloadUrl } from '../api/client';
import type { AlertItem, AuthUser, ComplianceSummaryResponse } from '../api/types';

type MonthlyReportProps = {
  currentUser?: AuthUser | null;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asAlerts(value: unknown): AlertItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const record = asRecord(item);
    return {
      code: String(record.code ?? '-'),
      level: String(record.level ?? 'INFO'),
      message: String(record.message ?? ''),
    };
  });
}

type TrendPoint = {
  period: string;
  total_revenue: number;
  alerts_count: number;
};

function TrendChart({
  data,
  field,
  stroke,
  fillId,
  emptyLabel,
}: {
  data: TrendPoint[];
  field: 'total_revenue' | 'alerts_count';
  stroke: string;
  fillId: string;
  emptyLabel: string;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-outline-variant text-sm text-outline sm:h-64">
        {emptyLabel}
      </div>
    );
  }

  const width = 400;
  const height = 120;
  const values = data.map((point) => Number(point[field]) || 0);
  const max = Math.max(...values, 1);
  const xStep = data.length > 1 ? width / (data.length - 1) : width;
  const points = values.map((value, index) => {
    const x = data.length > 1 ? index * xStep : width / 2;
    const y = height - (value / max) * 92 - 14;
    return { x, y, value, label: data[index].period };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(' ');
  const area = `${points[0].x},${height} ${line} ${points[points.length - 1].x},${height}`;

  return (
    <div className="h-48 w-full sm:h-64">
      <svg className="size-full" viewBox={`0 0 ${width} ${height + 22}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill={`url(#${fillId})`} />
        <polyline points={line} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point) => (
          <g key={`${point.label}-${point.x}`}>
            <circle cx={point.x} cy={point.y} r="3.5" fill="white" stroke={stroke} strokeWidth="2" />
          </g>
        ))}
        {points.map((point, index) => (
          <text
            key={`${point.label}-label`}
            x={point.x}
            y={height + 16}
            textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
            className="fill-outline text-[9px] font-bold"
          >
            {point.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function MonthlyReport({ currentUser }: MonthlyReportProps) {
  const [summary, setSummary] = useState<ComplianceSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setExplainOpen] = useState(false);
  const [, setExplainCode] = useState<string | null>(null);
  const [, setCorrectionOpen] = useState(false);
  const latest = asRecord(summary?.latest_estimation);
  const detail = asRecord(latest.calculation_detail);
  const dash = asRecord(detail.dashboard);
  const alerts = asAlerts(detail.alerts);
  const risk = String(dash.risk_level ?? '').toUpperCase();
  const hasTax = Boolean(summary?.has_data && summary.latest_estimation);
  const net = Number(summary?.total_revenue ?? latest.total_revenue ?? 0) || 0;
  const totalTax = Number(summary?.payable_tax ?? latest.payable_tax ?? latest.estimated_tax ?? 0) || 0;
  const alertCount = Number(summary?.alerts_count ?? dash.alerts_count ?? alerts.length) || 0;
  const trend = (summary?.trend ?? []).map((point) => ({
    period: point.period,
    total_revenue: Number(point.total_revenue) || 0,
    alerts_count: Number(point.alerts_count) || 0,
  }));
  const jobId = '';

  useEffect(() => {
    let alive = true;
    setLoading(true);
    void getComplianceSummary(currentUser?.id)
      .then((data) => {
        if (alive) setSummary(data);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [currentUser?.id]);

  const now = new Date();
  const periodLabel = `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 sm:space-y-8"
    >
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
            Báo cáo kinh doanh theo tháng
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-outline">
            Số liệu được tổng hợp theo các cửa hàng bạn đang theo dõi, hiển thị theo từng tháng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-2 rounded-full bg-surface-container px-3 py-1 text-xs font-medium text-on-surface">
            <span className="size-2 rounded-full bg-sky-700" />
            {periodLabel}
          </span>
          <Badge variant="outline">Tổng các shop</Badge>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            disabled
            title="Tính năng đang hoàn thiện"
          >
            <Send className="size-4" />
            Xuất báo cáo (sắp có)
          </Button>
          {jobId && (
            <button
              type="button"
              onClick={() => {
                setExplainCode(null);
                setExplainOpen(true);
              }}
              className="rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-bold text-primary hover:bg-primary/10"
            >
              Giải thích cảnh báo
            </button>
          )}
          {jobId && (
            <button
              type="button"
              onClick={() => setCorrectionOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-white px-3 py-1 text-xs font-bold text-on-surface shadow-sm hover:border-primary/40"
            >
              <Pencil className="size-3.5" />
              Sửa số &amp; tính lại
            </button>
          )}
        </div>
      </header>

      {loading && (
        <p className="text-sm text-outline">Đang tải dữ liệu thuế…</p>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
          <div className="mb-2 flex justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
              Tổng doanh thu thuần
            </span>
            <FileText className="size-5 text-primary-container" />
          </div>
          <p className="font-display text-2xl font-bold tracking-tight text-primary">
            {formatVnd(net)}
          </p>
          <p className="mt-3 flex items-center gap-1 text-xs text-sky-800">
            <TrendingUp className="size-3.5" />
            Tổng hợp doanh thu của các shop
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
          <div className="mb-2 flex justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
              Tổng cảnh báo
            </span>
            <AlertTriangle className="size-5 text-red-600" />
          </div>
          <p className="font-display text-2xl font-bold tracking-tight text-primary">
            {formatNumberVi(alertCount)}
          </p>
          <p className="mt-3 flex items-center gap-1 text-xs text-outline">
            <TrendingDown className="size-3.5 text-red-500" />
            Kiểm tra mục Tuân thủ
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
          <div className="mb-2 flex justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
              Thuế ước tính
            </span>
            <FileText className="size-5 text-secondary" />
          </div>
          <p className="font-display text-2xl font-bold tracking-tight text-primary">
            {formatVnd(totalTax)}
          </p>
          <p className="mt-3 flex items-center gap-1 text-xs text-outline">
            <History className="size-3.5" />
            GTGT + TNCN (ước)
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
          <div className="mb-2 flex justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
              Theo dõi ngưỡng
            </span>
            <FileText className="size-5 text-sky-800" />
          </div>
          <p className="font-display text-2xl font-bold tracking-tight text-primary">
            {Math.round(Number(dash.pct_of_threshold ?? 0) || 0)}%
          </p>
          <p className="mt-3 flex items-center gap-1 text-xs text-outline">
            <CheckCircle2 className="size-3.5 text-emerald-600" />
            So với ngưỡng nội bộ
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-primary">
                  Xu hướng doanh thu
                </h2>
                <p className="text-sm text-outline">Xu hướng doanh thu theo tháng của các cửa hàng</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-full border border-outline-variant bg-surface-container px-3 py-1 text-[11px] font-bold uppercase"
                >
                  Ngày
                </button>
                <button
                  type="button"
                  className="rounded-full px-3 py-1 text-[11px] font-bold uppercase text-outline hover:bg-surface-container"
                >
                  Tuần
                </button>
              </div>
            </div>
            <TrendChart
              data={trend}
              field="total_revenue"
              stroke="#2812ad"
              fillId="monthlyRevenueTrend"
              emptyLabel="Chua co du lieu trend doanh thu."
            />
          </div>

          <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-primary">
                  Xu hướng cảnh báo
                </h2>
                <p className="text-sm text-outline">Trend theo tổng số cảnh báo các shop</p>
              </div>
              <span className="inline-flex items-center gap-2 text-[11px] font-bold text-red-600">
                <span className="size-2 rounded-full bg-red-600" />
                Mức độ nghiêm trọng
              </span>
            </div>
            <TrendChart
              data={trend}
              field="alerts_count"
              stroke="#ba1a1a"
              fillId="monthlyAlertTrend"
              emptyLabel="Chua co du lieu trend canh bao."
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-outline-variant border-l-4 border-l-primary-container bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="size-5 text-primary-container" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Phân tích AI
              </span>
            </div>
            <p className="text-sm leading-relaxed text-on-surface">
              {hasTax
                ? risk === 'OK'
                  ? 'Dữ liệu sẵn sàng cho đối soát; kiểm tra bảng cảnh báo bên dưới nếu có.'
                  : risk === 'WARNING'
                    ? 'Cần xác nhận dữ liệu OCR trước khi chốt số liệu thuế.'
                    : risk === 'CONFIRM'
                      ? 'Nên đối soát thêm trước khi chốt số liệu thuế.'
                      : 'Xem chi tiết cảnh báo và kết quả trích xuất trên các trang khác.'
                : 'Kết nối API và hoàn tất ít nhất một phiên để xem tóm tắt từ máy chủ.'}
            </p>
            <button
              type="button"
              disabled={!jobId}
              onClick={() => {
                setExplainCode(null);
                setExplainOpen(true);
              }}
              className="mt-3 text-sm font-bold text-primary-container hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              Xem chi tiết cảnh báo
            </button>
          </div>

          <div className="rounded-xl border border-outline-variant bg-white p-4 shadow-[0_4px_20px_rgba(26,22,77,0.08)] sm:p-5">
            <div className="mb-3 flex justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-outline">
                Ngưỡng báo cáo
              </h3>
              <span className="font-mono text-sm font-bold text-primary">
                {Math.round(Number(dash.pct_of_threshold ?? 0) || 0)}%
              </span>
            </div>
            <div className="mb-3 h-3 w-full overflow-hidden rounded-full bg-surface-container">
              <div
                className="relative h-full rounded-full bg-primary-container"
                style={{
                  width: `${Math.min(100, Math.max(0, Number(dash.pct_of_threshold ?? 0)))}%`,
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              </div>
            </div>
            <p className="text-sm text-outline">
              Tỷ lệ theo dõi so với ngưỡng nội bộ (tham chiếu pháp lý trong luồng tính thuế).
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {jobId && (
              <a
                href={reportDownloadUrl(jobId)}
                download
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-primary-container py-4 text-sm font-display font-bold text-white shadow-lg shadow-primary/15 transition-all hover:opacity-90 active:scale-[0.98]"
              >
                <FileText className="size-5" />
                Tải CSV báo cáo
              </a>
            )}
            <Button variant="outline" block className="py-4" type="button" disabled>
              <Code2 className="size-5" />
              Xuất JSON (sắp có)
            </Button>
            <Button variant="primary" block className="bg-secondary py-4 hover:opacity-95" type="button" disabled>
              <Send className="size-5" />
              Gửi kế toán (sắp có)
            </Button>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-outline-variant bg-white shadow-[0_4px_20px_rgba(26,22,77,0.08)]">
        <div className="flex flex-col gap-2 border-b border-outline-variant px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <h2 className="font-display text-lg font-bold text-primary">
            Cảnh báo từ phiên
          </h2>
        </div>
        {alerts.length === 0 ? (
          <p className="p-6 text-sm text-outline">Không có cảnh báo hoặc chưa có dữ liệu.</p>
        ) : (
          <Table bare className="min-w-[520px]">
            <TableHead>
              <TableRow className="hover:bg-transparent">
                <TableHeaderCell>Mã</TableHeaderCell>
                <TableHeaderCell>Nội dung</TableHeaderCell>
                <TableHeaderCell>Mức độ</TableHeaderCell>
                <TableHeaderCell className="text-right">Trạng thái</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {alerts.map((a) => (
                <TableRow key={`${a.code}-${a.message}`}>
                  <TableCell className="font-mono text-xs">
                    <button
                      type="button"
                      className="text-left font-mono text-primary hover:underline"
                      onClick={() => {
                        setExplainCode(a.code);
                        setExplainOpen(true);
                      }}
                    >
                      {a.code}
                    </button>
                  </TableCell>
                  <TableCell className="max-w-md text-sm">
                    <button
                      type="button"
                      className="w-full text-left hover:text-primary"
                      onClick={() => {
                        setExplainCode(a.code);
                        setExplainOpen(true);
                      }}
                    >
                      {a.message}
                    </button>
                  </TableCell>
                  <TableCell className="text-xs font-bold uppercase text-outline">
                    {a.level}
                  </TableCell>
                  <TableCell className="text-right">
                    <StatusBadge status={alertLevelToSync(a.level)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

    </motion.div>
  );
}
