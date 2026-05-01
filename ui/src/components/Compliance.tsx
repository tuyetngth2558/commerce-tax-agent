import { motion } from 'motion/react';
import { Download, RefreshCw, Lightbulb } from 'lucide-react';
import { Button } from './ui/Button';
import { useJobs } from '../hooks/useJobs';
import { useLatestCompletedTax } from '../hooks/useLatestCompletedTax';
import { formatVnd } from '../lib/format';
import { reportDownloadUrl } from '../api/client';

function scoreLabel(score: number): string {
  if (score >= 80) return 'Xuất sắc';
  if (score >= 55) return 'Ổn định';
  return 'Cần chú ý';
}

export default function ComplianceScore() {
  const { jobs, refetch } = useJobs(12000);
  const { tax, loading: taxLoading } = useLatestCompletedTax(jobs);
  const dash = tax?.dashboard ?? {};
  const hasData = tax?.status === 'done' && dash && Object.keys(dash).length > 0;

  const risk = String(dash.risk_level ?? 'OK').toUpperCase();
  const scoreFromRisk =
    risk === 'WARNING' ? 42 : risk === 'CONFIRM' ? 65 : 88;
  const score = hasData ? scoreFromRisk : 83;

  const pct = Number(dash.pct_of_threshold ?? 0) || 0;
  const alerts = Number(dash.alerts_count ?? tax?.alerts?.length ?? 0) || 0;
  const revenueVal = Number(tax?.tax_result?.annualized_revenue ?? 0) || 0;
  const taxVal = Number(tax?.tax_result?.total_tax_due ?? 0) || 0;

  const metrics = hasData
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
    : [
        { label: 'Tỷ lệ chứng từ hợp lệ', value: 94 },
        { label: 'Mức lệch dữ liệu', value: 82 },
        { label: 'Khoảng cách đến ngưỡng', value: 71 },
        { label: 'Số lần chỉnh sửa', value: 45 },
      ];

  const insightCards = [
    {
      title: 'Phân tích kiểm toán AI',
      lead: 'Theo dõi cảnh báo từ phiên xử lý mới nhất',
      body: hasData
        ? `Hệ thống ghi nhận ${alerts} cảnh báo; mức rủi ro: ${risk}. Doanh thu quy đổi năm ${formatVnd(revenueVal)}.`
        : 'Tải dữ liệu và chờ xử lý xong để xem cảnh báo thực tế từ API tính thuế.',
      btn: 'Xem lại hồ sơ',
      accent: 'border-l-primary',
    },
    {
      title: 'Ngưỡng 500 triệu',
      lead: 'Tiến độ theo dõi',
      body: hasData
        ? `Ước đạt khoảng ${Math.round(pct)}% so với ngưỡng quy định (tham chiếu nội bộ).`
        : 'Chưa có dữ liệu phiên hoàn tất để tính tỷ lệ.',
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
      className="space-y-8"
    >
      <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="mb-2 font-display text-3xl font-bold text-primary">
            Sức khỏe tuân thủ
          </h1>
          <p className="max-w-2xl leading-relaxed text-outline italic">
            Đánh giá dựa trên phiên xử lý gần nhất trên máy chủ (thuế GTGT/TNCN, cảnh báo, ngưỡng
            doanh thu). Dữ liệu minh họa dưới đây chỉ hiển thị khi chưa có phiên hoàn tất.
          </p>
          {taxLoading && (
            <p className="mt-2 text-xs text-outline">Đang tải kết quả thuế…</p>
          )}
          {hasData && (
            <p className="mt-2 text-sm text-on-surface">
              Thuế ước tính còn phải nộp:{' '}
              <strong className="text-primary">{formatVnd(taxVal)}</strong>
            </p>
          )}
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
          <Button
            variant="outline"
            size="md"
            className="gap-2 text-xs uppercase tracking-widest"
            onClick={() => {
              const id = jobs.find((j) => j.status === 'done')?.job_id;
              if (id) window.open(reportDownloadUrl(id), '_blank', 'noopener,noreferrer');
            }}
          >
            <Download size={16} /> Xuất báo cáo
          </Button>
          <Button
            size="md"
            className="gap-2 text-xs uppercase tracking-widest shadow-lg shadow-primary/20"
            onClick={() => void refetch()}
          >
            <RefreshCw size={16} /> Làm mới
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        <div className="relative col-span-12 flex min-h-[420px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-primary/20 bg-primary/5 p-8 lg:col-span-7 lg:min-h-[500px] lg:p-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#4136C3_0%,transparent_50%)] opacity-10" />

          <div className="relative z-10 text-center">
            <h3 className="mb-8 font-display text-2xl font-bold text-primary lg:mb-12">
              Điểm tổng quát
            </h3>

            <div className="relative mx-auto flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80">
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
                  className="fill-none stroke-emerald-500"
                  strokeWidth="10"
                  strokeLinecap="round"
                  pathLength={100}
                  initial={{ strokeDasharray: '0 100' }}
                  animate={{ strokeDasharray: `${score} ${100 - score}` }}
                  transition={{ duration: 1.6, ease: 'easeOut' }}
                />
              </svg>
              <div className="text-center">
                <p className="font-black leading-none tracking-tighter text-primary text-7xl sm:text-[100px]">
                  {score}
                </p>
                <div className="mt-4 inline-block rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em] text-emerald-800">
                  {scoreLabel(score)}
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap justify-center gap-6 lg:mt-12 lg:gap-10">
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

        <div className="col-span-12 flex flex-col rounded-3xl border border-outline-variant bg-white p-8 shadow-sm lg:col-span-5 lg:p-10">
          <div className="mb-10 flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-on-surface">Chi tiết</h3>
            <span className="rounded-lg border border-primary/10 bg-primary/5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-primary">
              Phiên mới nhất
            </span>
          </div>

          <div className="flex-grow space-y-10">
            {metrics.map((m, i) => (
              <div key={m.label} className="space-y-4">
                <div className="flex items-end justify-between">
                  <label className="text-sm font-bold text-on-surface/80">{m.label}</label>
                  <span className="font-mono text-base font-bold text-primary">{m.value}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-surface-container">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${m.value}%` }}
                    transition={{ duration: 1.5, delay: i * 0.15 }}
                    className="relative h-full rounded-full bg-primary-container"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent" />
                  </motion.div>
                </div>
                <div className="flex gap-4">
                  <button
                    type="button"
                    className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
                  >
                    Xem lý do
                  </button>
                  <button
                    type="button"
                    className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
                  >
                    Cách cải thiện
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border-l-4 border-primary bg-primary/5 p-6">
            <div className="flex gap-4">
              <Lightbulb size={20} className="shrink-0 text-primary" />
              <p className="text-sm italic leading-relaxed text-on-surface">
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
            className={`group col-span-12 flex flex-col justify-between rounded-3xl border border-outline-variant bg-white p-8 shadow-sm transition-all hover:shadow-md lg:col-span-4 border-l-8 ${c.accent}`}
          >
            <div className="space-y-4">
              <h4 className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">
                {c.title}
              </h4>
              <p className="text-lg font-bold leading-tight text-on-surface">{c.lead}</p>
              <p className="text-sm leading-relaxed text-outline">{c.body}</p>
            </div>
            <button
              type="button"
              className="mt-8 h-12 w-full rounded-xl border border-outline-variant bg-surface text-xs font-bold uppercase tracking-widest text-on-surface transition-all hover:border-primary hover:text-primary"
            >
              {c.btn}
            </button>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
