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
  if (score >= 80) return 'An toàn';
  if (score >= 50) return 'Cảnh báo';
  return 'Rủi ro';
}

function scoreTone(score: number) {
  if (score < 50) {
    return {
      stroke: 'stroke-red-500',
      text: 'text-red-600',
      badge: 'bg-red-100 text-red-700',
    };
  }
  if (score < 80) {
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
};

export default function ComplianceScore({ currentUser }: ComplianceScoreProps) {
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

  const pct = Number(dash.pct_of_threshold ?? 0) || 0;
  const alerts = Number(dash.alerts_count ?? tax?.alerts?.length ?? 0) || 0;
  const revenueVal = Number(tax?.tax_result?.annualized_revenue ?? 0) || 0;
  const taxVal = Number(tax?.tax_result?.total_tax_due ?? 0) || 0;

  const metrics = hasTaxSession
    ? [
        {
          label: 'Theo dõi ngưỡng 500 triệu (%)',
          value: Math.min(100, Math.max(0, Math.round(pct))),
        },
        {
          label: 'Mức cảnh báo (chuẩn hóa)',
          value: Math.min(100, Math.round(alerts * 14)),
        },
        {
          label: 'Ổn định tính thuế',
          value: Math.max(35, Math.min(100, 95 - alerts * 6)),
        },
        {
          label: 'Hoàn tất phiên gần nhất',
          value: jobs.some((j) => j.status === 'done') ? 100 : 0,
        },
      ]
    : summary?.metrics ?? [];

  const insightCards = [
    {
      title: 'Phân tích kiểm toán AI',
      lead: 'Theo dõi cảnh báo từ phiên xử lý mới nhất',
      body: hasData
        ? `Hệ thống ghi nhận ${alerts} cảnh báo; mức rủi ro: ${risk}. Doanh thu quy đổi năm ${formatVnd(revenueVal)}.`
        : 'Chưa có dữ liệu tax_estimations trong database để tính điểm.',
      btn: 'Xem lại hồ sơ',
      accent: 'border-l-primary',
    },
    {
      title: 'Ngưỡng 500 triệu',
      lead: 'Tiến độ theo dõi',
      body: hasData
        ? `Ước đạt khoảng ${Math.round(pct)}% so với ngưỡng quy định (tham chiếu nội bộ).`
        : 'Chưa có dữ liệu doanh thu trong database để tính tỷ lệ.',
      btn: 'Thiết lập cảnh báo',
      accent: 'border-l-secondary',
    },
    {
      title: 'Tài liệu & báo cáo',
      lead: 'Xuất CSV tổng hợp',
      body: 'Từ trang Lịch sử hoặc Tải dữ liệu, tải file báo cáo cho kế toán sau khi phiên ở trạng thái đã xong.',
      btn: 'Tải xuống gói tài liệu',
      accent: 'border-l-primary-container',
    },
  ];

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
            Đánh giá dựa trên phiên xử lý gần nhất trên máy chủ (thuế GTGT/TNCN, cảnh báo, ngưỡng
            doanh thu). Dữ liệu minh họa dưới đây chỉ hiển thị khi chưa có phiên hoàn tất.
          </p>
          {taxLoading && (
            <p className="mt-2 text-xs text-outline">Đang tải kết quả thuế…</p>
          )}
          {summaryLoading && (
            <p className="mt-2 text-xs text-outline">Đang tải dữ liệu MongoDB…</p>
          )}
          {summaryError && (
            <p className="mt-2 text-xs text-red-600">{summaryError}</p>
          )}
          {!summaryLoading && !hasData && !summaryError && (
            <p className="mt-2 text-xs text-outline">
              Chưa có dữ liệu tax_estimations trong database.
            </p>
          )}
          {hasData && (
            <p className="mt-2 text-sm text-on-surface">
              Thuế ước tính còn phải nộp:{' '}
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
                  {hasData ? scoreLabel(score) : 'Chưa có dữ liệu'}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-4 lg:mt-8 lg:gap-6">
              {[
                { label: 'Rủi ro &lt; 50', color: 'bg-red-500' },
                { label: 'Cảnh báo 50–79', color: 'bg-amber-500' },
                { label: 'An toàn &gt; 79', color: 'bg-emerald-500' },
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
                Chưa có chỉ số compliance từ database.
              </div>
            )}
            {metrics.map((m, i) => (
              <div key={m.label} className="space-y-3">
                <div className="flex items-end justify-between">
                  <label className="text-xs font-bold text-on-surface/80">{m.label}</label>
                  <span className="font-mono text-base font-bold text-primary">{m.value}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${m.value}%` }}
                    transition={{ duration: 1.5, delay: i * 0.15 }}
                    className="relative h-full rounded-full bg-primary-container"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent" />
                  </motion.div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="text-[10px] font-black uppercase tracking-widest text-on-surface/60 transition-colors hover:text-primary hover:underline"
                  >
                    Xem lý do
                  </button>
                  <button
                    type="button"
                    className="text-[10px] font-black uppercase tracking-widest text-on-surface/60 transition-colors hover:text-primary hover:underline"
                  >
                    Cách cải thiện
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 rounded-xl border-l-4 border-primary bg-primary/5 p-4">
            <div className="flex gap-3">
              <Lightbulb size={20} className="shrink-0 text-primary" />
              <p className="text-xs leading-relaxed text-on-surface">
                {hasData
                  ? `Mức rủi ro hệ thống: ${risk}. Theo dõi ngưỡng doanh thu và xử lý cảnh báo trước khi chốt số liệu.`
                  : 'Chưa có phiên hoàn tất: hãy tải file tại mục Tải dữ liệu và đợi trạng thái “đã đồng bộ” trên Lịch sử.'}
              </p>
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
