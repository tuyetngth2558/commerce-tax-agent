import { motion } from 'motion/react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  FileCheck,
  Download,
  Brain,
  Loader2,
  AlertTriangle,
  Pencil,
  Check,
  Calendar,
  HardDrive,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { ChangeEvent, DragEvent, KeyboardEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { jobStatusToSync } from '../lib/jobStatus';
import { useJobs } from '../hooks/useJobs';
import { useLatestCompletedTax } from '../hooks/useLatestCompletedTax';
import ExplainTaxModal from '../components/tax/ExplainTaxModal';
import CorrectionModal from '../components/tax/CorrectionModal';
import UploadReviewPanel from '../components/upload/UploadReviewPanel';
import {
  deleteJob,
  getStores,
  reportDownloadUrl,
  uploadSettlementFiles,
  waitForExtraction,
  getAuditLogs,
} from '../api/client';
import type { AuthUser, StoreSummary, AuditLogSummary, CorrectionResponse } from '../api/types';
import { formatVnd } from '../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';

const IMG_EXT = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp', 'bmp', 'tiff', 'tif']);

function extOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
}

function partitionFiles(list: FileList | null): { csvs: File[]; invoices: File[] } {
  const csvs: File[] = [];
  const invoices: File[] = [];
  if (!list?.length) return { csvs, invoices };
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    const ext = extOf(f.name);
    if (ext === 'csv') csvs.push(f);
    else if (IMG_EXT.has(ext)) invoices.push(f);
  }
  return { csvs, invoices };
}

export function useAuditLogs(userId?: string | null) {
  const [logs, setLogs] = useState<AuditLogSummary[]>([]);
  const fetchLogs = useCallback(async () => {
    try {
      const res = await getAuditLogs(userId);
      setLogs(res.audit_logs);
    } catch (e) {
      // ignore silently for now
    }
  }, [userId]);
  useEffect(() => { void fetchLogs(); }, [fetchLogs]);
  return { logs, refetchLogs: fetchLogs };
}

function appendUniqueFiles(current: File[], next: File[]): File[] {
  const seen = new Set(current.map((f) => `${f.name}:${f.size}:${f.lastModified}`));
  const merged = [...current];
  next.forEach((file) => {
    const key = `${file.name}:${file.size}:${file.lastModified}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(file);
    }
  });
  return merged;
}

function summaryAfterCorrection(r: CorrectionResponse): string {
  const tr = r.tax_result;
  const dash = (r.dashboard ?? {}) as Record<string, unknown>;
  const net = Number(tr?.net_revenue ?? 0);
  const totalTax = Number(tr?.total_tax_due ?? 0);
  const n = r.alerts?.length ?? 0;
  const statusText =
    typeof dash.status_text === 'string' && dash.status_text.trim()
      ? dash.status_text.trim()
      : '';
  const alertsLine =
    n === 0 ? 'Không còn cảnh báo sau lần tính lại.' : `Còn ${n} cảnh báo — nên xem phần giải thích bên dưới.`;
  return [
    'Đã tính lại xong.',
    `Doanh thu thuần ${formatVnd(net)}; thuế ước tính ${formatVnd(totalTax)}.`,
    alertsLine,
    statusText,
  ]
    .filter((s) => s.length > 0)
    .join(' ');
}

type UploadDataProps = {
  currentUser?: AuthUser | null;
  onNavigate?: (id: string) => void;
};

export default function UploadData({ currentUser, onNavigate }: UploadDataProps) {
  const { jobs, loading: jobsLoading, error: jobsError, refetch } = useJobs(8000, currentUser?.id);
  const { logs, refetchLogs } = useAuditLogs(currentUser?.id);
  const { jobId, tax, refetchTax } = useLatestCompletedTax(jobs);
  const csvRef = useRef<HTMLInputElement>(null);
  const invoiceRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explainOpen, setExplainOpen] = useState(false);
  const [explainCode, setExplainCode] = useState<string | null>(null);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [stagedCsvs, setStagedCsvs] = useState<File[]>([]);
  const [stagedInvoices, setStagedInvoices] = useState<File[]>([]);
  const [reviewFocusJobId, setReviewFocusJobId] = useState<string | null>(null);
  const [reviewRefreshKey, setReviewRefreshKey] = useState(0);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [uploadZoneCollapsed, setUploadZoneCollapsed] = useState(false);

  const alertsCount = tax?.alerts?.length ?? 0;
  const panelJobId = reviewFocusJobId ?? jobId;

  const openExplain = (code: string | null) => {
    setExplainCode(code);
    setExplainOpen(true);
  };

  const pickCsv = useCallback(() => csvRef.current?.click(), []);
  const pickInvoice = useCallback(() => invoiceRef.current?.click(), []);

  useEffect(() => {
    let alive = true;
    setStoresLoading(true);
    void getStores(currentUser?.id)
      .then((data) => {
        if (!alive) return;
        setStores(data.stores);
        setSelectedStoreId((current) => current || data.stores[0]?.id || '');
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setStoresLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [currentUser?.id]);

  useEffect(() => {
    if (stagedCsvs.length > 0 || stagedInvoices.length > 0) {
      setUploadZoneCollapsed(false);
    }
  }, [stagedCsvs.length, stagedInvoices.length]);

  const buildUploadBatches = () => {
    if (stagedCsvs.length === 1 && stagedInvoices.length === 1) {
      return [{ csv: stagedCsvs[0], invoice: stagedInvoices[0] }];
    }
    return [
      ...stagedCsvs.map((csv) => ({ csv, invoice: null as File | null })),
      ...stagedInvoices.map((invoice) => ({ csv: null as File | null, invoice })),
    ];
  };

  const runPipelines = async () => {
    const batches = buildUploadBatches();
    if (batches.length === 0) {
      setError('Chọn ít nhất một file CSV hoặc chứng từ (ảnh/PDF).');
      return;
    }
    if (!currentUser?.id) {
      setError('Can dang nhap truoc khi upload.');
      return;
    }
    if (!selectedStoreId) {
      setError('Chon cua hang truoc khi upload file doanh thu.');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(`Đang tải ${batches.length} phiên lên máy chủ...`);
    try {
      const uploads = await Promise.all(
        batches.map((batch) =>
          uploadSettlementFiles(batch.csv, batch.invoice, {
            userId: currentUser.id,
            storeId: selectedStoreId,
          })
        )
      );
      setReviewFocusJobId(uploads[0]?.job_id ?? null);
      setMessage(`Đã nhận ${uploads.length} phiên. Đang chờ trích xuất & đối soát...`);
      const results = await Promise.allSettled(uploads.map((up) => waitForExtraction(up.job_id)));
      const failed = results.filter((r) => r.status === 'rejected').length;
      setMessage(
        failed > 0
          ? `Hoàn tất ${uploads.length - failed}/${uploads.length} phiên; ${failed} phiên cần kiểm tra lại.`
          : `Hoàn tất ${uploads.length} phiên: CSV/VLM -> đối soát -> tax preview.`
      );
      setStagedCsvs([]);
      setStagedInvoices([]);
      await refetch();
      void refetchLogs();
      if (failed === 0 && uploads.length > 0) {
        setUploadZoneCollapsed(true);
        setMessage('Đã xử lý xong. Đang chuyển sang Lịch sử để xem kết quả...');
        setTimeout(() => onNavigate?.('history'), 1200);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tải lên thất bại');
      setMessage(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDemoUpload = async () => {
    if (!selectedStoreId) {
      setError('Vui lòng chọn hoặc thêm cửa hàng trước.');
      return;
    }
    const dummyCsv = new File(['mock_revenue,fee\n150000000,1000000'], 'demo_settlement.csv', { type: 'text/csv' });
    const dummyImg = new File(['mock_image_data'], 'demo_invoice.jpg', { type: 'image/jpeg' });
    
    setBusy(true);
    try {
        const upload = await uploadSettlementFiles(dummyCsv, dummyImg, { userId: currentUser!.id, storeId: selectedStoreId });
        setReviewFocusJobId(upload.job_id);
        await waitForExtraction(upload.job_id);
        setUploadZoneCollapsed(true);
        await refetch();
        void refetchLogs();
    } catch(e) {
        setError('Demo failed');
    } finally {
        setBusy(false);
    }
  };

  const onSubmitStaged = () => void runPipelines();

  const onCsvChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { csvs } = partitionFiles(e.target.files);
    if (csvs.length) setStagedCsvs((current) => appendUniqueFiles(current, csvs));
    e.target.value = '';
  };

  const onInvoiceChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { invoices } = partitionFiles(e.target.files);
    if (invoices.length) setStagedInvoices((current) => appendUniqueFiles(current, invoices));
    e.target.value = '';
  };

  const removeStagedCsv = (file: File) => {
    setStagedCsvs((current) =>
      current.filter((item) => item !== file)
    );
  };

  const removeStagedInvoice = (file: File) => {
    setStagedInvoices((current) =>
      current.filter((item) => item !== file)
    );
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    const { csvs, invoices } = partitionFiles(e.dataTransfer.files);
    if (csvs.length || invoices.length) {
      setStagedCsvs((current) => appendUniqueFiles(current, csvs));
      setStagedInvoices((current) => appendUniqueFiles(current, invoices));
      setMessage(
        `Đã nhận ${csvs.length + invoices.length} file từ kéo thả. Kiểm tra danh sách bên dưới rồi bấm Xử lý.`
      );
    }
  };

  const recentJobs = jobs.slice(0, 10);
  const selectionValid = !!(stagedCsvs.length || stagedInvoices.length) && !!selectedStoreId;
  const summaryParts: string[] = [];
  if (stagedCsvs.length) summaryParts.push(`${stagedCsvs.length} CSV`);
  if (stagedInvoices.length) summaryParts.push(`${stagedInvoices.length} chứng từ`);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-8"
    >
      <div className="mb-6 sm:mb-8">
        <h2 className="mb-2 font-display text-2xl font-bold sm:text-3xl">
          Tải dữ liệu lên
        </h2>
        <p className="text-sm leading-relaxed text-outline sm:text-base">
          Tải file doanh thu và chứng từ để hệ thống xử lý tự động, sau đó xem cảnh báo và chỉnh sửa dữ
          liệu ngay tại trang này khi cần.
        </p>
      </div>

      <input
        ref={csvRef}
        type="file"
        className="hidden"
        accept=".csv"
        multiple
        onChange={onCsvChange}
      />
      <input
        ref={invoiceRef}
        type="file"
        className="hidden"
        accept=".pdf,.jpg,.jpeg,.png,.webp,.bmp,.tiff,.tif"
        multiple
        onChange={onInvoiceChange}
      />

      {(error || jobsError) && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Lỗi:</strong> {error || jobsError}
        </div>
      )}

      {message && !error && (
        <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
          {busy && <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" />}
          <span>{message}</span>
        </div>
      )}

      <div className="rounded-2xl border border-outline-variant bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-on-surface">
              Chọn cửa hàng
            </h3>
            <p className="text-sm text-outline">
              Kết quả xử lý sẽ được lưu theo cửa hàng.
            </p>
          </div>
        </div>
        <select
          value={selectedStoreId}
          onChange={(e) => setSelectedStoreId(e.target.value)}
          disabled={busy || storesLoading || stores.length === 0}
          className="min-h-12 w-full rounded-xl border border-outline-variant bg-white px-4 text-sm font-medium text-on-surface outline-none focus:border-primary focus:ring-4 focus:ring-primary/5 disabled:bg-surface disabled:text-outline"
        >
          <option value="">
            {storesLoading ? 'Đang tải cửa hàng...' : 'Chọn cửa hàng'}
          </option>
          {stores.map((store) => (
            <option key={store.id} value={store.id}>
              {store.store_name ?? store.store_code ?? store.id}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {uploadZoneCollapsed && stagedCsvs.length === 0 && stagedInvoices.length === 0 ? (
            <button
              type="button"
              onClick={() => setUploadZoneCollapsed(false)}
              className="flex w-full items-center justify-between gap-4 rounded-2xl border border-outline-variant bg-white p-4 text-left shadow-sm transition-colors hover:border-primary/40 sm:p-5"
              aria-expanded={false}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <UploadCloud className="size-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-on-surface sm:text-base">
                    Khu vực tải file đã thu gọn
                  </p>
                  <p className="mt-0.5 text-xs text-outline sm:text-sm">
                    Bấm để mở rộng — kéo thả hoặc chọn CSV và chứng từ.
                  </p>
                </div>
              </div>
              <ChevronDown className="size-5 shrink-0 text-outline" aria-hidden />
            </button>
          ) : (
            <>
              <div
                role="button"
                tabIndex={0}
                onKeyDown={(e: KeyboardEvent) => e.key === 'Enter' && pickCsv()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className={`relative rounded-2xl border-2 border-dashed border-primary/20 bg-primary/5 p-5 text-center transition-all sm:p-7 ${
                  busy ? 'pointer-events-none opacity-70' : ''
                }`}
              >
                <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-white shadow-lg sm:size-16">
                  {busy ? (
                    <Loader2 className="size-7 animate-spin text-primary" />
                  ) : (
                    <UploadCloud size={30} className="fill-primary/10 text-primary" />
                  )}
                </div>
                <h3 className="mb-1.5 font-display text-lg font-bold text-on-surface sm:text-xl">
                  Kéo thả file vào đây
                </h3>
                <p className="mx-auto mb-4 max-w-md text-xs leading-relaxed text-outline sm:text-sm">
                  Định dạng: <strong>CSV, JPG, PNG, PDF</strong>. Có thể chọn hoặc kéo thả nhiều file cùng lúc.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button type="button" variant="outline" disabled={busy} onClick={pickCsv}>
                    <FileText className="size-4" />
                    Chọn CSV
                  </Button>
                  <Button type="button" variant="outline" disabled={busy} onClick={pickInvoice}>
                    <ImageIcon className="size-4" />
                    Chọn ảnh hóa đơn
                  </Button>
                  <a
                    href="/sample-settlement.csv"
                    download
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline-variant bg-white px-4 text-sm font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
                  >
                    <Download size={16} />
                    Tải CSV mẫu
                  </a>
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {[
                    { label: 'CSV settlement', icon: FileText },
                    { label: 'Hình ảnh', icon: ImageIcon },
                    { label: 'PDF hóa đơn', icon: FileCheck },
                  ].map((tag) => (
                    <div
                      key={tag.label}
                      className="flex items-center gap-1.5 rounded-lg border border-outline-variant bg-white px-2.5 py-1.5 text-[11px] font-bold tracking-wide text-primary shadow-sm"
                    >
                      <tag.icon size={14} />
                      {tag.label}
                    </div>
                  ))}
                </div>
              </div>

              {(stagedCsvs.length > 0 || stagedInvoices.length > 0) && (
                <div className="rounded-3xl border border-outline-variant bg-white p-5 shadow-sm sm:p-6">
                  <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-display text-lg font-bold text-on-surface">File đã chọn</h3>
                      <p className="text-sm text-outline">{summaryParts.join(' · ') || '—'}</p>
                    </div>
                    <StatusBadge
                      status={selectionValid ? 'synced' : 'error'}
                      label={selectionValid ? 'Sẵn sàng xử lý' : 'Thiếu file'}
                    />
                  </div>
                  <ul className="mb-4 space-y-2 text-sm">
                    {stagedCsvs.map((file) => (
                      <li key={`${file.name}:${file.size}:${file.lastModified}`} className="flex items-center justify-between gap-3 rounded-xl bg-surface-container px-3 py-2">
                        <span className="truncate font-medium">{file.name}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                            CSV
                          </span>
                          <button
                            type="button"
                            className="flex size-7 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                            onClick={() => removeStagedCsv(file)}
                            disabled={busy}
                            aria-label={`Xóa ${file.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                    {stagedInvoices.map((file) => (
                      <li key={`${file.name}:${file.size}:${file.lastModified}`} className="flex items-center justify-between gap-3 rounded-xl bg-surface-container px-3 py-2">
                        <span className="truncate font-medium">{file.name}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded bg-secondary/15 px-2 py-0.5 text-[10px] font-bold text-secondary">
                            IMG
                          </span>
                          <button
                            type="button"
                            className="flex size-7 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                            onClick={() => removeStagedInvoice(file)}
                            disabled={busy}
                            aria-label={`Xóa ${file.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <Button
                    type="button"
                    variant="primary"
                    block
                    className="gap-2"
                    disabled={busy || !selectionValid}
                    onClick={onSubmitStaged}
                  >
                    <Brain size={20} />
                    Xử lý
                  </Button>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-outline transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={busy || stagedCsvs.length > 0 || stagedInvoices.length > 0}
                  title={
                    stagedCsvs.length > 0 || stagedInvoices.length > 0
                      ? 'Xóa file đang chọn hoặc xử lý xong để thu gọn'
                      : undefined
                  }
                  onClick={() => setUploadZoneCollapsed(true)}
                >
                  <ChevronUp className="size-4" />
                  Thu gọn khu vực tải
                </button>
              </div>
            </>
          )}

          {panelJobId && (
            <UploadReviewPanel
              jobId={panelJobId}
              busy={busy}
              onExplain={(code) => openExplain(code ?? null)}
              refreshKey={reviewRefreshKey}
            />
          )}

          <div>
            <h3 className="mb-3 font-display text-sm font-bold tracking-wider text-outline">
              Upload gần nhất (tối đa 10 dòng)
            </h3>
            <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm sm:rounded-3xl">
              {jobsLoading && jobs.length === 0 ? (
                <p className="p-6 text-sm text-outline">Đang tải…</p>
              ) : jobs.length === 0 ? (
                <p className="p-6 text-sm text-outline">Chưa có phiên nào.</p>
              ) : (
                <Table bare className="min-w-[560px]">
                  <TableHead>
                    <TableRow className="hover:bg-transparent">
                      <TableHeaderCell>Mã phiên</TableHeaderCell>
                      <TableHeaderCell>Tệp</TableHeaderCell>
                      <TableHeaderCell>Loại</TableHeaderCell>
                      <TableHeaderCell>Trạng thái</TableHeaderCell>
                      <TableHeaderCell className="text-right">Thao tác</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentJobs.map((j) => (
                      <TableRow key={j.job_id}>
                        <TableCell className="font-mono text-xs">
                          {j.job_id.slice(0, 8)}…
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-sm">
                          {j.filename ?? '—'}
                        </TableCell>
                        <TableCell className="text-xs text-outline">
                          {j.file_kind ?? '—'}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={jobStatusToSync(j.status)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {j.status === 'done' && (
                              <a
                                href={reportDownloadUrl(j.job_id)}
                                download
                                className="text-xs font-bold text-primary hover:underline"
                              >
                                CSV báo cáo
                              </a>
                            )}
                            <button
                              type="button"
                              className="text-xs font-bold text-red-600 hover:underline"
                              onClick={() =>
                                void deleteJob(j.job_id).then(() => refetch())
                              }
                            >
                              Xóa
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
            {jobs.length > 2 && (
              <p className="mt-2 text-xs text-outline">
                Và {jobs.length - 2} phiên khác — xem thêm tại Lịch sử.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <div className="space-y-2.5 rounded-2xl border border-outline-variant bg-white p-4 shadow-sm sm:p-5">
            <h4 className="font-display text-[10px] font-black uppercase tracking-[0.2em] text-outline">
              Yêu cầu file
            </h4>
            <ul className="space-y-2.5 text-xs leading-relaxed text-on-surface sm:text-sm">
              <li className="flex gap-2.5">
                <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>
                  <strong>Một hoặc nhiều file CSV</strong> settlement (doanh thu, phí sàn, hoàn trả).
                </span>
              </li>
              <li className="flex gap-2.5">
                <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>
                  <strong>Một hoặc nhiều ảnh/PDF</strong> hóa đơn — hệ thống sẽ tạo các phiên xử lý song song.
                </span>
              </li>
              <li className="flex gap-2.5">
                <Calendar className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>Ngày / kỳ khớp báo cáo.</span>
              </li>
              <li className="flex gap-2.5">
                <HardDrive className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>Dung lượng hợp lệ (theo giới hạn máy chủ).</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3 rounded-2xl border border-outline-variant border-l-4 border-l-primary bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-primary/10 p-2">
                <AlertTriangle size={18} className="text-primary" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-on-surface">
                  Explain Tax &amp; Correction
                </h4>
                <div className="mt-8 flex justify-center gap-4 text-[13px] items-center">
                  <a href="#" className="font-bold text-primary hover:underline">
                    Xem hướng dẫn
                  </a>
                  <span className="text-outline-variant">•</span>
                  <a href="#" className="font-bold text-outline hover:text-primary">
                    Tải CSV mẫu
                  </a>
                  <span className="text-outline-variant">•</span>
                  <button 
                    type="button" 
                    onClick={handleDemoUpload} 
                    disabled={busy}
                    className="font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1"
                  >
                    <Brain size={14} /> Thử nghiệm Demo
                  </button>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-outline">
                  Luồng: <strong>Cảnh báo → Giải thích → Sửa số → Tính lại</strong> — phiên hoàn tất gần
                  nhất{' '}
                  {jobId ? (
                    <span className="font-mono">({jobId.slice(0, 8)}…)</span>
                  ) : (
                    '(chưa có)'
                  )}
                  .
                </p>
              </div>
            </div>

            {jobId ? (
              <>
                <p className="text-xs leading-relaxed text-outline sm:text-sm">
                  {alertsCount > 0 ? (
                    <>
                      <strong>{alertsCount}</strong> cảnh báo — mở giải thích hoặc chỉnh VLM/CSV rồi tính
                      lại.
                    </>
                  ) : (
                    <>Chưa có cảnh báo; vẫn có thể chỉnh số nếu cần.</>
                  )}
                </p>
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    block
                    className="justify-center gap-2 py-2.5"
                    onClick={() => openExplain(null)}
                  >
                    <AlertTriangle size={16} />
                    Xem giải thích
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    block
                    className="justify-center gap-2 py-2.5"
                    onClick={() => setCorrectionOpen(true)}
                  >
                    <Pencil size={16} />
                    Sửa dữ liệu &amp; tính lại
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-xs leading-relaxed text-outline sm:text-sm">
                Hoàn tất một phiên upload ở trên để dùng Explain và Correction.
              </p>
            )}
          </div>
        </div>
      </div>

      <ExplainTaxModal
        open={explainOpen}
        onClose={() => setExplainOpen(false)}
        jobId={jobId}
        highlightCode={explainCode}
        onSuaDuLieu={() => setCorrectionOpen(true)}
      />
      <CorrectionModal
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        jobId={jobId}
        onSuccess={(result) => {
          void refetchTax();
          setReviewRefreshKey((k) => k + 1);
          setError(null);
          setMessage(summaryAfterCorrection(result));
        }}
      />
    </motion.div>
  );
}
