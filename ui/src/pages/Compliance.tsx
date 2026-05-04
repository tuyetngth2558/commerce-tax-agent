import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Download, RefreshCw, Lightbulb } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useJobs } from '../hooks/useJobs';
import { useLatestCompletedTax } from '../hooks/useLatestCompletedTax';
import { formatVnd } from '../lib/format';
import { getComplianceSummary, reportDownloadUrl } from '../api/client';
import type { AuthUser, ComplianceSummaryResponse } from '../api/types';

function scoreLabel(score: number): string {
  if (score >= 85) return 'Tốt';
  if (score >= 70) return 'Nên xem lại';
  return 'Cần chỉnh ngay';
}

function scoreTone(score: number) {
  if (score < 70) {
    return {
      stroke: 'stroke-red-500',
      text: 'text-red-600',
      badge: 'bg-red-100 text-red-700',
    };
  }
  if (score < 85) {
    return {
      stroke: 'stroke-amber-500',
      text: 'text-amber-600',
      badge: 'bg-amber-100 text-amber-800',
    };
  }
  return {
    stroke: 'stroke-emerald-500',
    text: 'text-emerald-600',
    badge: 'bg-emerald-100 text-emerald-800',
  };
}

type ComplianceScoreProps = {
  currentUser?: AuthUser | null;
  onNavigate?: (id: string) => void;
};

export default function ComplianceScore({ currentUser, onNavigate }: ComplianceScoreProps) {
  const { jobs, refetch } = useJobs(12000, currentUser?.id);
  const { tax, loading: taxLoading } = useLatestCompletedTax(jobs);
  const [summary, setSummary] = useState<ComplianceSummaryResponse | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void getComplianceSummary(currentUser?.id)
      .then((data) => {
        if (alive) setSummary(data);
      })
      .catch((err: Error) => {
        if (alive) setSummaryError(err.message);
      })
      .finally(() => {
        if (alive) setSummaryLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [currentUser?.id]);

  const dash = tax?.dashboard ?? {};
  const hasTaxSession = false;
  const hasData = hasTaxSession || Boolean(summary?.has_data);

  const risk = String(dash.risk_level ?? 'OK').toUpperCase();
  const scoreFromRisk =
    risk === 'WARNING' ? 42 : risk === 'CONFIRM' ? 65 : 88;
  const score = hasTaxSession ? scoreFromRisk : summary?.score ?? 0;
  const tone = scoreTone(score);
  const badgeText = hasData ? summary?.label ?? scoreLabel(score) : 'Chưa có dữ liệu';

  const pct = Number(dash.pct_of_threshold ?? 0) || 0;
  const alerts = Number(dash.alerts_count ?? tax?.alerts?.length ?? 0) || 0;
  const revenueVal = Number(tax?.tax_result?.annualized_revenue ?? 0) || 0;
  const taxVal = Number(tax?.tax_result?.total_tax_due ?? 0) || 0;

  const metrics = hasTaxSession
    ? [
        {
          label: 'Mức hiện tại so với ngưỡng 500 triệu',
          value: Math.min(100, Math.max(0, Math.round(pct))),
        },
        {
          label: 'Mức nhắc nhở tổng hợp (%)',
          value: Math.min(100, Math.round(alerts * 14)),
        },
        {
          label: 'Độ ổn định ước lượng (%)',
          value: Math.max(35, Math.min(100, 95 - alerts * 6)),
        },
        {
          label: 'Tiến độ hoàn tất phiên gần nhất (%)',
          value: jobs.some((j) => j.status === 'done') ? 100 : 0,
        },
      ]
    : summary?.metrics ?? [];

  const insightCards = [
    {
      title: 'Gợi ý từ hệ thống',
      lead: 'Những điểm đang được nhắc nhở',
      body: hasData
        ? `Hiện có ${alerts} nhắc nhở. Mức độ ưu tiên: ${risk === 'OK' ? 'bình thường' : risk === 'CONFIRM' ? 'nên kiểm tra' : 'cần xem xét'}. Doanh thu quy đổi cả năm (ước tính): ${formatVnd(revenueVal)}.`
        : 'Khi bạn tải dữ liệu và xử lý xong, phần này sẽ tóm tắt nhanh tình trạng hồ sơ.',
      btn: 'Xem hồ sơ',
      accent: 'border-l-primary',
    },
    {
      title: 'Mức doanh thu cần lưu ý',
      lead: 'So với mức tham chiếu 500 triệu/năm',
      body: hasData
        ? `Khoảng ${Math.round(pct)}% so với mức tham chiếu (chỉ mang tính minh họa, không thay thế tư vấn chuyên môn).`
        : 'Chưa có số liệu để hiển thị.',
      btn: 'Tìm hiểu thêm',
      accent: 'border-l-secondary',
    },
    {
      title: 'Tải về',
      lead: 'Báo cáo tổng hợp',
      body: 'Trong mục Lịch sử hoặc Tải dữ liệu, bạn có thể tải file sau khi xử lý xong.',
      btn: 'Hướng dẫn tải',
      accent: 'border-l-primary-container',
    },
  ];

  function isPercentMetricRow(label: string): boolean {
    const L = label.toLowerCase();
    return (
      L.includes('tiến độ') ||
      L.includes('theo dõi ngưỡng') ||
      L.includes('mức lệch') ||
      L.includes('mức chênh lệch') ||
      L.includes('tỷ lệ') ||
      L.includes('(%)') ||
      L.includes('so với ngưỡng 500 triệu') ||
      (L.includes('%') && !L.includes('điểm'))
    );
  }

  function targetPageForMetricReason(label: string): string {
    const L = label.toLowerCase();
    if (L.includes('gần ngưỡng') || L.includes('so với ngưỡng 500 triệu')) return 'reports';
    if (L.includes('chưa cập nhật') || L.includes('dữ liệu thiếu')) return 'upload';
    if (L.includes('dữ liệu lệch') || L.includes('chênh lệch')) return 'audit';
    if (L.includes('sửa nhiều lần')) return 'history';
    return 'history';
  }

  function targetPageForMetricImprove(label: string): string {
    const L = label.toLowerCase();
    if (L.includes('gần ngưỡng') || L.includes('so với ngưỡng 500 triệu')) return 'yearend';
    if (L.includes('chưa cập nhật') || L.includes('dữ liệu thiếu')) return 'upload';
    if (L.includes('dữ liệu lệch') || L.includes('chênh lệch')) return 'history';
    if (L.includes('sửa nhiều lần')) return 'history';
    return 'upload';
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="mb-2 font-display text-2xl font-bold text-on-surface sm:text-3xl">
            Sức khỏe tuân thủ
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-outline">
            Điểm phản ánh mức độ &quot;ổn định&quot; của hồ sơ shop: hồ sơ đầy đủ, số liệu khớp nhau, cập nhật đều
            đặn và các yếu tố cần lưu ý khác. Điểm càng cao càng tốt; đây chỉ là công cụ hỗ trợ, không thay thế tư
            vấn kế toán hay thuế.
          </p>
          {taxLoading && (
            <p className="mt-2 text-xs text-outline">Đang tải kết quả thuế…</p>
          )}
          {summaryLoading && (
            <p className="mt-2 text-xs text-outline">Đang tải dữ liệu…</p>
          )}
          {summaryError && (
            <p className="mt-2 text-xs text-red-600">{summaryError}</p>
          )}
          {!summaryLoading && !hasData && !summaryError && (
            <p className="mt-2 text-xs text-outline">Chưa có đủ dữ liệu để tính điểm. Hãy tải và xử lý dữ liệu trước.</p>
          )}
          {hasData && (
            <p className="mt-2 text-sm text-on-surface">
              Số thuế dự kiến (tham khảo):{' '}
              <strong className="text-primary">{formatVnd(taxVal)}</strong>
            </p>
          )}
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            variant="outline"
            size="md"
            className="gap-2 text-xs uppercase tracking-widest text-on-surface hover:text-primary"
            onClick={() => {
              const id = jobs.find((j) => j.status === 'done')?.job_id;
              if (id) window.open(reportDownloadUrl(id), '_blank', 'noopener,noreferrer');
            }}
          >
            <Download size={16} /> Xuất báo cáo
          </Button>
          <Button
            size="md"
            className="gap-2 text-xs uppercase tracking-widest text-white shadow-lg shadow-primary/20"
            onClick={() => void refetch()}
          >
            <RefreshCw size={16} /> Làm mới
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="relative col-span-12 flex min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-primary/20 bg-primary/5 p-5 lg:col-span-7 lg:min-h-[380px] lg:p-6">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#4136C3_0%,transparent_50%)] opacity-10" />

          <div className="relative z-10 text-center">
            <h3 className="mb-5 font-display text-xl font-bold text-primary lg:mb-6">
              Điểm tổng quát
            </h3>

            <div className="relative mx-auto flex h-52 w-52 items-center justify-center sm:h-64 sm:w-64">
              <svg className="absolute inset-0 size-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="fill-none stroke-white/30"
                  strokeWidth="10"
                  pathLength={100}
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="40"
                  className={`fill-none ${tone.stroke}`}
                  strokeWidth="10"
                  strokeLinecap="round"
                  pathLength={100}
                  initial={{ strokeDasharray: '0 100' }}
                  animate={{ strokeDasharray: `${score} ${100 - score}` }}
                  transition={{ duration: 1.6, ease: 'easeOut' }}
                />
              </svg>
              <div className="text-center">
                <p className={`font-black leading-none tracking-tighter ${tone.text} text-5xl sm:text-7xl`}>
                  {hasData ? score : '--'}
                </p>
                <div className={`mt-3 inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${tone.badge}`}>
                  {badgeText}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-4 lg:mt-8 lg:gap-6">
              {[
                { label: 'Cần chỉnh ngay 0–69', color: 'bg-red-500' },
                { label: 'Nên xem lại 70–84', color: 'bg-amber-500' },
                { label: 'Tốt 85–100', color: 'bg-emerald-500' },
              ].map((l) => (
                <div key={l.label} className="flex items-center gap-2">
                  <div className={`size-3 rounded-full ${l.color}`} />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-outline">
                    {l.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-12 flex flex-col rounded-2xl border border-outline-variant bg-white p-5 shadow-sm lg:col-span-5 lg:p-6">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-on-surface">Chi tiết</h3>
            <span className="rounded-lg border border-primary/10 bg-primary/5 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-primary">
              Phiên mới nhất
            </span>
          </div>

          <div className="flex-grow space-y-6">
            {metrics.length === 0 && (
              <div className="rounded-2xl border border-dashed border-outline-variant p-6 text-sm text-outline">
                Chưa có chi tiết điểm để hiển thị.
              </div>
            )}
            {metrics.map((m, i) => {
              const isPercent = isPercentMetricRow(m.label);
              const barW = isPercent ? Math.min(100, m.value) : Math.min(100, m.value * 8);
              return (
              <div key={`${m.label}-${i}`} className="space-y-3">
                <div className="flex items-end justify-between gap-2">
                  <label className="text-xs font-bold text-on-surface/80">{m.label}</label>
                  <span className="shrink-0 font-mono text-base font-bold text-primary">
                    {isPercent ? `${m.value}%` : `${m.value} điểm`}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${barW}%` }}
                    transition={{ duration: 1.5, delay: i * 0.15 }}
                    className="relative h-full rounded-full bg-primary-container"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent" />
                  </motion.div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="text-[10px] font-semibold tracking-wide text-on-surface/60 transition-colors hover:text-primary hover:underline"
                    onClick={() => onNavigate?.(targetPageForMetricReason(m.label))}
                  >
                    Xem lý do
                  </button>
                  <button
                    type="button"
                    className="text-[10px] font-semibold tracking-wide text-on-surface/60 transition-colors hover:text-primary hover:underline"
                    onClick={() => onNavigate?.(targetPageForMetricImprove(m.label))}
                  >
                    Gợi ý cải thiện
                  </button>
                </div>
              </div>
              );
            })}
          </div>

          <div className="mt-7 rounded-xl border-l-4 border-primary bg-primary/5 p-4">
            <div className="flex gap-3">
              <Lightbulb size={20} className="shrink-0 text-primary" />
              <div className="space-y-2">
                <p className="text-xs leading-relaxed text-on-surface">
                  {hasData
                    ? `Trạng thái hồ sơ: ${risk === 'OK' ? 'ổn định' : risk === 'CONFIRM' ? 'nên xem lại vài hạng mục' : 'có hạng mức cần quan tâm'}. Bạn có thể làm mới sau khi cập nhật dữ liệu.`
                    : 'Hãy tải dữ liệu ở mục Tải dữ liệu, chờ xử lý xong rồi quay lại đây.'}
                </p>
                {hasData && alerts > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate?.('upload')}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Mở giải thích cảnh báo
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {insightCards.map((c) => (
          <div
            key={c.title}
            className={`group col-span-12 flex flex-col justify-between rounded-2xl border border-outline-variant bg-white p-5 shadow-sm transition-all hover:shadow-md lg:col-span-4 border-l-4 ${c.accent}`}
          >
            <div className="space-y-3">
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                {c.title}
              </h4>
              <p className="text-base font-bold leading-tight text-on-surface">{c.lead}</p>
              <p className="text-xs leading-relaxed text-outline">{c.body}</p>
            </div>
            <button
              type="button"
              className="mt-5 h-10 w-full rounded-lg border border-outline-variant bg-white text-[11px] font-bold uppercase tracking-widest text-on-surface transition-all hover:border-primary hover:bg-primary/5 hover:text-primary"
            >
              {c.btn}
            </button>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
