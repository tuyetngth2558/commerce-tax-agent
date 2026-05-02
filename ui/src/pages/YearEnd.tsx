import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  Check,
  ClipboardCheck,
  Clock,
  FileDown,
  FileText,
  Mail,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Wallet,
  Gavel,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { getYearEndSummary } from '../api/client';
import type { AuthUser, YearEndSummaryResponse } from '../api/types';
import { formatVnd } from '../lib/format';

const glass =
  'rounded-xl border border-outline-variant/80 bg-white/70 shadow-[0_4px_20px_rgba(26,22,77,0.06)] backdrop-blur-md';

type YearEndProps = {
  currentUser?: AuthUser | null;
};

export default function YearEnd({ currentUser }: YearEndProps) {
  const [summary, setSummary] = useState<YearEndSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void getYearEndSummary(undefined, currentUser?.id)
      .then((data) => {
        if (alive) setSummary(data);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [currentUser?.id]);

  const readiness = summary?.readiness_score ?? 0;
  const checklist = summary?.checklist ?? [];
  const latestDocument = summary?.latest_document;
  const latestDocumentName = String(
    latestDocument?.document_number ?? latestDocument?.pdf_url ?? 'Chưa có chứng từ'
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-[1200px] space-y-8"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
            Bộ Hồ sơ Tuân thủ Cuối năm
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-outline">
            Tổng hợp KPI, danh mục hồ sơ và mức sẵn sàng kiểm toán theo thiết kế
            Scaify.
          </p>
        </div>
        <Badge>{summary?.year ? `Năm Tài chính ${summary.year}` : 'Chưa có dữ liệu'}</Badge>
      </header>
      {loading && <p className="text-sm text-outline">Đang tải dữ liệu MongoDB…</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        <div className={`${glass} flex flex-col justify-between p-5 sm:p-6`}>
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-secondary">
              Tổng doanh thu
            </p>
            <p className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
              {formatVnd(summary?.total_revenue ?? 0)}
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs text-emerald-600">
              <TrendingUp className="size-3.5 shrink-0" />
              Dựa trên revenue_reports
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            <div className="rounded-lg bg-primary/10 p-3 text-primary">
              <Wallet className="size-6" />
            </div>
          </div>
        </div>

        <div className={`${glass} flex flex-col justify-between p-5 sm:p-6`}>
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-secondary">
              Thuế đã khấu trừ
            </p>
            <p className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
              {formatVnd(summary?.deducted_tax_amount ?? 0)}
            </p>
            <p className="mt-2 text-xs text-outline">Dựa trên tax_deduction_documents</p>
          </div>
          <div className="mt-4 flex justify-end">
            <div className="rounded-lg bg-sky-100 p-3 text-sky-800">
              <Wallet className="size-6" />
            </div>
          </div>
        </div>

        <div
          className={`${glass} flex flex-col justify-between border-l-4 border-l-emerald-500 p-5 sm:p-6`}
        >
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-secondary">
              Hồ sơ đã hoàn thành
            </p>
            <p className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
              {summary?.completed_reports ?? 0}/{summary?.total_reports ?? 0}
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs text-emerald-600">
              <Check className="size-3.5 shrink-0" />
              {readiness}% sẵn sàng kiểm toán
            </p>
          </div>
          <div className="mt-4 flex justify-end">
            <div className="rounded-lg bg-emerald-100 p-3 text-emerald-800">
              <Gavel className="size-6" />
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-6 lg:col-span-8">
          <div className={`${glass} overflow-hidden`}>
            <div className="flex flex-col gap-3 border-b border-outline-variant/60 bg-white/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
                <ClipboardCheck className="size-5 text-primary" />
                Danh mục hồ sơ đã hoàn thành
              </h2>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary hover:underline"
              >
                <RefreshCw className="size-4" />
                Xác minh lại tất cả
              </button>
            </div>
            <ul className="divide-y divide-outline-variant/40">
              {checklist.length === 0 && (
                <li className="p-5 text-sm text-outline">
                  Chưa có dữ liệu hồ sơ cuối năm trong database.
                </li>
              )}
              {checklist.map((row) => (
                <li
                  key={row.title}
                  className="flex flex-col gap-2 p-4 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                        row.done ? 'bg-emerald-100' : 'bg-slate-200'
                      }`}
                    >
                      {row.done ? (
                        <Check className="size-4 text-emerald-600" strokeWidth={3} />
                      ) : (
                        <Clock className="size-4 text-slate-500" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-on-surface">
                        {row.title}
                      </p>
                      <p className="text-xs text-outline">{row.sub}</p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-outline sm:text-right">
                    {row.meta}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="ai-border rounded-xl bg-gradient-to-r from-indigo-50/80 to-transparent p-5 sm:p-6">
            <div className="flex gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                <Sparkles className="size-5" />
              </div>
              <div>
                <h3 className="mb-2 font-display text-base font-bold text-on-surface">
                  Thông tin hiệu quả từ AI
                </h3>
                <p className="text-sm leading-relaxed text-outline">
                  {summary?.has_data
                    ? `Hệ thống đã tổng hợp ${summary.completed_reports}/${summary.total_reports} hạng mục từ MongoDB cho năm ${summary.year}.`
                    : 'Chưa có dữ liệu revenue_reports, tax_estimations hoặc tax_deduction_documents để tổng hợp hồ sơ cuối năm.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className={`${glass} flex flex-col items-center p-6 text-center sm:p-8`}>
            <p className="mb-6 text-[11px] font-bold uppercase tracking-widest text-secondary">
              Tình trạng hoàn thành
            </p>
            <div className="relative mb-8 flex size-40 items-center justify-center sm:size-48">
              <svg className="absolute size-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  className="text-slate-100"
                  stroke="currentColor"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  className="text-primary-container"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeDasharray={`${(readiness / 100) * 2 * Math.PI * 44} ${2 * Math.PI * 44}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="relative">
                <p className="text-4xl font-black text-on-surface">{readiness}%</p>
                <p className="text-xs font-medium text-outline">
                  Mức sẵn sàng kiểm toán
                </p>
              </div>
            </div>
            <div className="w-full space-y-3">
              <Button variant="secondary" block className="py-4">
                <FileDown className="size-5" />
                Xuất bộ hồ sơ
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" size="sm" className="h-12">
                  <Mail className="size-4" />
                  Gửi kế toán
                </Button>
                <Button variant="outline" size="sm" className="h-12">
                  <FileText className="size-4" />
                  Tải PDF
                </Button>
              </div>
            </div>
            <div className="mt-8 w-full border-t border-outline-variant/50 pt-6">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-outline">Mức độ sẵn sàng kiểm toán</span>
                <span className="font-bold text-emerald-600">
                  {readiness >= 80 ? 'Xuất sắc' : readiness >= 50 ? 'Đang hoàn thiện' : 'Cần bổ sung'}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${readiness}%` }} />
              </div>
            </div>
          </div>

          <div className={`${glass} overflow-hidden p-0`}>
            <img
              src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80"
              alt=""
              className="h-36 w-full object-cover"
            />
            <div className="p-4">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-outline">
                Kết quả tạo gần nhất
              </p>
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <FileText className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {latestDocumentName}
                  </p>
                  <p className="text-[10px] text-outline">
                    {latestDocument ? 'Dữ liệu từ tax_deduction_documents' : 'Chưa có chứng từ trong database'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
