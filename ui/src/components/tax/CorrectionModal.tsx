import { useEffect, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCcw, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { getExtraction, getTax, postCorrection } from '../../api/client';
import type { CorrectionPayload } from '../../api/types';
import { formatVnd } from '../../lib/format';

type CorrectionModalProps = {
  open: boolean;
  onClose: () => void;
  jobId: string | null;
  onSuccess: () => void;
};

type FormState = {
  revenue_raw: string;
  platform_fees: string;
  refunds: string;
  industry: string;
  period: string;
  tax_withheld_gtgt: string;
  tax_withheld_tncn: string;
  total_amount: string;
  issue_date: string;
};

const emptyForm = (): FormState => ({
  revenue_raw: '',
  platform_fees: '',
  refunds: '',
  industry: 'other',
  period: '',
  tax_withheld_gtgt: '',
  tax_withheld_tncn: '',
  total_amount: '',
  issue_date: '',
});

function parseNum(s: string): number | undefined {
  const t = s.replace(/,/g, '').trim();
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function diffPayload(initial: FormState, current: FormState): CorrectionPayload {
  const out: CorrectionPayload = {};
  const changed = (a: string, b: string) => parseNum(a) !== parseNum(b);
  if (changed(current.revenue_raw, initial.revenue_raw)) {
    const v = parseNum(current.revenue_raw);
    if (v !== undefined) out.revenue_raw = v;
  }
  if (changed(current.platform_fees, initial.platform_fees)) {
    const v = parseNum(current.platform_fees);
    if (v !== undefined) out.platform_fees = v;
  }
  if (changed(current.refunds, initial.refunds)) {
    const v = parseNum(current.refunds);
    if (v !== undefined) out.refunds = v;
  }
  if (current.industry !== initial.industry) out.industry = current.industry;
  if (current.period.trim() !== initial.period.trim()) {
    const p = current.period.trim();
    if (p) out.period = p;
  }
  if (changed(current.tax_withheld_gtgt, initial.tax_withheld_gtgt)) {
    const v = parseNum(current.tax_withheld_gtgt);
    if (v !== undefined) out.tax_withheld_gtgt = v;
  }
  if (changed(current.tax_withheld_tncn, initial.tax_withheld_tncn)) {
    const v = parseNum(current.tax_withheld_tncn);
    if (v !== undefined) out.tax_withheld_tncn = v;
  }
  if (changed(current.total_amount, initial.total_amount)) {
    const v = parseNum(current.total_amount);
    if (v !== undefined) out.total_amount = v;
  }
  if (current.issue_date.trim() !== initial.issue_date.trim()) {
    const d = current.issue_date.trim();
    if (d) out.issue_date = d;
  }
  return out;
}

export default function CorrectionModal({
  open,
  onClose,
  jobId,
  onSuccess,
}: CorrectionModalProps) {
  const [initial, setInitial] = useState<FormState>(emptyForm());
  const [form, setForm] = useState<FormState>(emptyForm());
  const [loadingData, setLoadingData] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !jobId) {
      setErr(null);
      setOkMsg(null);
      return;
    }
    let cancelled = false;
    setLoadingData(true);
    setErr(null);
    setOkMsg(null);
    void Promise.all([getExtraction(jobId), getTax(jobId)])
      .then(([ex, tx]) => {
        if (cancelled) return;
        const csv = ex.csv_result as Record<string, unknown> | undefined;
        const ocr = ex.ocr_result as Record<string, unknown> | undefined;
        const tr = tx.tax_result as Record<string, unknown> | undefined;

        const next: FormState = {
          revenue_raw: csv?.revenue_raw != null ? String(csv.revenue_raw) : '',
          platform_fees: csv?.platform_fees != null ? String(csv.platform_fees) : '',
          refunds: csv?.refunds != null ? String(csv.refunds) : '',
          industry:
            typeof csv?.industry === 'string' && csv.industry !== 'N/A'
              ? csv.industry
              : 'other',
          period: typeof csv?.period === 'string' && csv.period !== 'N/A' ? csv.period : '',
          tax_withheld_gtgt:
            tr?.tax_withheld_gtgt != null ? String(tr.tax_withheld_gtgt) : '',
          tax_withheld_tncn:
            tr?.tax_withheld_tncn != null ? String(tr.tax_withheld_tncn) : '',
          total_amount: ocr?.total != null ? String(ocr.total) : '',
          issue_date:
            typeof ocr?.issue_date === 'string' && ocr.issue_date !== 'N/A'
              ? ocr.issue_date
              : '',
        };
        setForm(next);
        setInitial({ ...next });
      })
      .catch((e) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : 'Không tải được dữ liệu phiên');
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, jobId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const update = (key: keyof FormState, v: string) => {
    setForm((f) => ({ ...f, [key]: v }));
    setOkMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!jobId) return;
    const payload = diffPayload(initial, form);
    const keys = Object.keys(payload).filter((k) => payload[k as keyof CorrectionPayload] !== undefined);
    if (keys.length === 0) {
      setErr('Chưa có thay đổi nào so với dữ liệu hiện tại.');
      return;
    }
    setSubmitting(true);
    setErr(null);
    setOkMsg(null);
    try {
      await postCorrection(jobId, payload);
      setOkMsg('Đã cập nhật dữ liệu và tính lại kết quả thành công.');
      onSuccess();
      const snap = { ...form };
      setInitial(snap);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Gửi chỉnh sửa thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
            aria-label="Đóng"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="correction-title"
            className="relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-outline-variant bg-white shadow-2xl"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-outline-variant px-5 py-4">
              <div>
                <h2 id="correction-title" className="font-display text-xl font-bold text-primary">
                  Điều chỉnh &amp; tính lại
                </h2>
                <p className="mt-1 text-sm text-outline">
                  Sửa số liệu CSV / VLM; máy chủ tính lại thuế và cảnh báo ngay.
                </p>
                <p className="mt-1 font-mono text-[11px] text-outline">job_id: {jobId ?? '—'}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-outline hover:bg-surface-container"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {loadingData && (
                  <p className="text-sm text-outline">Đang tải số liệu phiên…</p>
                )}
                {err && (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {err}
                  </p>
                )}
                {okMsg && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    {okMsg}
                  </p>
                )}

                {!loadingData && (
                  <>
                    <div className="rounded-2xl border border-outline-variant bg-primary/5 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-outline">
                        Giá trị OCR / VLM hiện tại
                      </p>
                      <p className="mt-1 font-display text-xl font-bold text-primary">
                        {formatVnd(parseNum(initial.total_amount) ?? 0)}
                      </p>
                      <p className="mt-2 text-xs text-outline">
                        Kiểm tra với chứng từ gốc; sửa ô bên dưới nếu sai hoặc độ tin cậy thấp.
                      </p>
                    </div>
                    <div className="rounded-2xl border border-primary/20 bg-surface-container-low/90 p-4 text-sm">
                      <p className="font-bold text-primary">Ảnh hưởng sau khi cập nhật</p>
                      <p className="mt-1 leading-relaxed text-outline">
                        Sau khi bấm Tính lại, hệ thống cập nhật doanh thu, thuế GTGT/TNCN,
                        đối soát CSV–chứng từ và danh sách cảnh báo (tax preview).
                      </p>
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-outline">
                      Chứng từ / VLM
                    </p>
                    <Input
                      label="Tổng tiền (VND)"
                      name="total_amount"
                      inputMode="decimal"
                      value={form.total_amount}
                      onChange={(e) => update('total_amount', e.target.value)}
                      hint="Sửa khi VLM trích sai tổng tiền"
                    />
                    <Input
                      label="Ngày chứng từ (YYYY-MM-DD)"
                      name="issue_date"
                      value={form.issue_date}
                      onChange={(e) => update('issue_date', e.target.value)}
                    />

                    <p className="pt-2 text-[11px] font-bold uppercase tracking-wider text-outline">
                      Tổng hợp CSV
                    </p>
                    <Input
                      label="Doanh thu gộp (revenue_raw)"
                      name="revenue_raw"
                      inputMode="decimal"
                      value={form.revenue_raw}
                      onChange={(e) => update('revenue_raw', e.target.value)}
                    />
                    <Input
                      label="Phí sàn"
                      name="platform_fees"
                      inputMode="decimal"
                      value={form.platform_fees}
                      onChange={(e) => update('platform_fees', e.target.value)}
                    />
                    <Input
                      label="Hoàn trả"
                      name="refunds"
                      inputMode="decimal"
                      value={form.refunds}
                      onChange={(e) => update('refunds', e.target.value)}
                    />

                    <div className="space-y-1.5">
                      <label className="ml-1 text-[10px] font-display font-bold uppercase tracking-widest text-outline">
                        Ngành (industry)
                      </label>
                      <select
                        className="w-full rounded-xl border border-outline-variant bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/5"
                        value={form.industry}
                        onChange={(e) => update('industry', e.target.value)}
                      >
                        <option value="goods">goods</option>
                        <option value="services">services</option>
                        <option value="manufacturing">manufacturing</option>
                        <option value="transport">transport</option>
                        <option value="other">other</option>
                      </select>
                    </div>

                    <Input
                      label="Kỳ (period)"
                      name="period"
                      value={form.period}
                      onChange={(e) => update('period', e.target.value)}
                      hint="VD: 2024-03 hoặc 2024-Q1"
                    />

                    <p className="pt-2 text-[11px] font-bold uppercase tracking-wider text-outline">
                      Thuế khấu trừ
                    </p>
                    <Input
                      label="GTGT đã khấu trừ"
                      name="tax_withheld_gtgt"
                      inputMode="decimal"
                      value={form.tax_withheld_gtgt}
                      onChange={(e) => update('tax_withheld_gtgt', e.target.value)}
                    />
                    <Input
                      label="TNCN đã khấu trừ"
                      name="tax_withheld_tncn"
                      inputMode="decimal"
                      value={form.tax_withheld_tncn}
                      onChange={(e) => update('tax_withheld_tncn', e.target.value)}
                    />
                  </>
                )}
              </div>

              <div className="flex gap-3 border-t border-outline-variant px-5 py-4">
                <Button type="button" variant="outline" block onClick={onClose}>
                  Hủy
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  block
                  disabled={loadingData || submitting || !jobId}
                  className="gap-2"
                >
                  <RefreshCcw className={`size-4 ${submitting ? 'animate-spin' : ''}`} />
                  {submitting ? 'Đang tính lại…' : 'Tính lại thuế'}
                </Button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
