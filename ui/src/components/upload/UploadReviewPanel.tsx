import { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  FileImage,
  GitCompare,
  Loader2,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { getExtraction, getTax } from '../../api/client';
import type { ExtractionResponse, TaxResponse } from '../../api/types';
import { formatVnd } from '../../lib/format';

type Props = {
  jobId: string | null;
  busy?: boolean;
  onExplain: () => void;
};

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

export default function UploadReviewPanel({ jobId, busy, onExplain }: Props) {
  const [ex, setEx] = useState<ExtractionResponse | null>(null);
  const [tx, setTx] = useState<TaxResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) {
      setEx(null);
      setTx(null);
      setLoadError(null);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      if (cancelled) return;
      setLoading(true);
      try {
        const [e, t] = await Promise.all([getExtraction(jobId), getTax(jobId)]);
        if (cancelled) return;

        const extractionDone = e.status !== 'processing';
        const taxDone = t.status === 'done';

        setEx(extractionDone ? e : null);
        setTx(taxDone ? t : null);
        setLoadError(null);

        if (!extractionDone || !taxDone) {
          timer = setTimeout(() => {
            void poll();
          }, 2000);
        }
      } catch (error) {
        if (cancelled) return;
        setEx(null);
        setTx(null);
        setLoadError(error instanceof Error ? error.message : 'Không tải được kết quả từ máy chủ.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [jobId]);

  if (!jobId) return null;

  const csv = ex?.csv_result as Record<string, unknown> | undefined;
  const ocr = ex?.ocr_result as Record<string, unknown> | undefined;
  const industry =
    typeof csv?.industry === 'string' && csv.industry !== 'N/A' ? csv.industry : '—';
  const revenueCsv = num(csv?.revenue_raw);
  const feesCsv = num(csv?.platform_fees);
  const refundsCsv = num(csv?.refunds);
  const totalOcr = num(ocr?.total);
  const issueDate = typeof ocr?.issue_date === 'string' ? ocr.issue_date : '—';
  const mst = typeof ocr?.withholding_org_tax_code === 'string' ? ocr.withholding_org_tax_code : '—';

  const delta = revenueCsv > 0 || totalOcr > 0 ? Math.abs(revenueCsv - totalOcr) : 0;
  const mismatchAlerts =
    tx?.alerts?.some(
      (a) =>
        String(a.code).toUpperCase().includes('DISC') ||
        String(a.message).toLowerCase().includes('lệch')
    ) ?? false;
  const showMismatch = mismatchAlerts || (delta > 0 && revenueCsv > 0 && totalOcr > 0 && delta > 5_000);

  const pct = num(tx?.dashboard?.pct_of_threshold);
  const alertCount = tx?.alerts?.length ?? 0;
  const extractDone = !!ex && ex.status !== 'processing';
  const taxDone = !!tx;

  return (
    <div className="space-y-6 rounded-3xl border border-outline-variant bg-white p-5 shadow-sm sm:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-bold text-primary">Trích xuất &amp; đối soát</h3>
            <Badge variant="outline" className="text-[10px] uppercase">
              OCR + Parse CSV
            </Badge>
          </div>
          <p className="text-sm text-outline">
            Xem trước khi vào Trang chủ — so khớp CSV settlement với chứng từ (VLM/OCR).
          </p>
        </div>
        {busy && <Loader2 className="size-6 shrink-0 animate-spin text-primary" />}
      </div>

      {loading && !ex && (
        <p className="text-sm text-outline">Đang tải kết quả trích xuất…</p>
      )}
      {loadError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {loadError}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-outline-variant/80 bg-surface-container-low/50 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-outline">
            <FileSpreadsheet className="size-4 text-primary" />
            CSV (settlement)
          </div>
          {csv ? (
            <ul className="space-y-2 text-sm">
              <li className="flex justify-between gap-2">
                <span className="text-outline">Ngành hàng</span>
                <span className="font-mono">{industry}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-outline">Doanh thu gộp</span>
                <span className="font-mono font-semibold text-on-surface">{formatVnd(revenueCsv)}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-outline">Phí sàn</span>
                <span className="font-mono">{formatVnd(feesCsv)}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-outline">Hoàn trả</span>
                <span className="font-mono">{formatVnd(refundsCsv)}</span>
              </li>
            </ul>
          ) : (
            <p className="text-sm text-outline">Chưa có CSV trong phiên hoặc đang xử lý.</p>
          )}
        </div>

        <div className="rounded-2xl border border-outline-variant/80 bg-surface-container-low/50 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-outline">
            <FileImage className="size-4 text-primary" />
            Chứng từ (VLM/OCR)
          </div>
          {ocr ? (
            <ul className="space-y-2 text-sm">
              <li className="flex justify-between gap-2">
                <span className="text-outline">Tổng tiền</span>
                <span className="font-mono font-semibold text-on-surface">{formatVnd(totalOcr)}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-outline">Ngày HĐ</span>
                <span className="font-mono text-xs">{issueDate}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-outline">MST tổ chức KTT</span>
                <span className="max-w-[140px] truncate font-mono text-xs">{mst}</span>
              </li>
            </ul>
          ) : (
            <p className="text-sm text-outline">Chưa có chứng từ hoặc đang xử lý.</p>
          )}
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            showMismatch
              ? 'border-amber-300 bg-amber-50/80'
              : 'border-emerald-200 bg-emerald-50/60'
          }`}
        >
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-outline">
            <GitCompare className="size-4 text-primary" />
            Đối soát nhanh
          </div>
          {csv && ocr ? (
            <>
              <p className="text-sm text-on-surface">
                Chênh <span className="font-mono font-bold">{formatVnd(delta)}</span> giữa doanh thu CSV và
                tổng tiền chứng từ.
              </p>
              <p className="mt-2 text-xs font-semibold text-on-surface">
                {showMismatch ? (
                  <span className="text-amber-900">Cần xem giải thích hoặc chỉnh số.</span>
                ) : (
                  <span className="text-emerald-900">Không phát hiện lệch lớn (theo rule hiện tại).</span>
                )}
              </p>
            </>
          ) : (
            <p className="text-sm text-outline">Cần đủ CSV và chứng từ để đối soát đầy đủ.</p>
          )}
          <Button
            type="button"
            variant="outline"
            block
            className="mt-4 gap-2 border-primary/30 py-3 text-primary"
            onClick={onExplain}
          >
            <Sparkles className="size-4" />
            Xem giải thích
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container/40 px-4 py-3">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-outline">
          Tiến trình (phiên {jobId.slice(0, 8)}…)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Upload', done: true },
            { label: 'OCR + Parse CSV', done: extractDone },
            { label: 'Đối soát & tính thuế', done: taxDone },
          ].map((s, i, arr) => (
            <div key={s.label} className="flex items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  s.done ? 'bg-primary text-white' : 'bg-surface-container text-outline'
                }`}
              >
                {s.label}
              </span>
              {i < arr.length - 1 && <span className="text-outline">→</span>}
            </div>
          ))}
        </div>
        {tx?.dashboard && (
          <p className="mt-3 text-xs text-outline">
            Thuế preview: ngưỡng ~{Math.round(pct)}% · {alertCount} cảnh báo
          </p>
        )}
      </div>
    </div>
  );
}
