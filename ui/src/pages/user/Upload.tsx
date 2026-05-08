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
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { jobStatusToSync } from '../../lib/jobStatus';
import { useJobs } from '../../hooks/useJobs';
import { useLatestCompletedTax } from '../../hooks/useLatestCompletedTax';
import ExplainTaxModal from '../../components/tax/ExplainTaxModal';
import CorrectionModal from '../../components/tax/CorrectionModal';
import UploadReviewPanel from '../../components/upload/UploadReviewPanel';
import {
  deleteJob,
  getStores,
  reportDownloadUrl,
  uploadSettlementFiles,
  waitForExtraction,
  getAuditLogs,
} from '../../api/client';
import type {
  AuthUser,
  StoreSummary,
  AuditLogSummary,
  CorrectionResponse,
  ECommerceWithholdingDocument,
  ExtractionResponse,
  TaxResponse,
} from '../../api/types';
import { formatVnd } from '../../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../../components/ui/Table';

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
  onNavigate?: (id: string, search?: string) => void;
};

export default function UploadData({ currentUser, onNavigate }: UploadDataProps) {
  const [searchParams] = useSearchParams();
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
  const [panelExtraction, setPanelExtraction] = useState<ExtractionResponse | null>(null);
  const [panelTax, setPanelTax] = useState<TaxResponse | null>(null);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [uploadZoneCollapsed, setUploadZoneCollapsed] = useState(false);
  const lastAutoCollapsedJobIdRef = useRef<string | null>(null);
  const [demoPreview, setDemoPreview] = useState(false);
  const [demoScenario, setDemoScenario] = useState<'match' | 'revenue_mismatch' | 'withheld_mismatch'>('match');
  const [demoExplainOpen, setDemoExplainOpen] = useState(false);
  const [demoCorrectionOpen, setDemoCorrectionOpen] = useState(false);

  const alertsCount = tax?.alerts?.length ?? 0;
  const panelJobId = reviewFocusJobId ?? jobId;
  const actionJobId = panelJobId;

  useEffect(() => {
    const jid = searchParams.get('job_id');
    if (!jid) return;
    setReviewFocusJobId(jid);
    setUploadZoneCollapsed(true);
  }, [searchParams]);

  useEffect(() => {
    // Tự động thu gọn khu vực kéo thả khi hệ thống đã trả kết quả cho phiên đang xem.
    // Chỉ làm khi:
    // - không bận xử lý
    // - không còn file đang chọn
    // - và chưa auto-collapse cho jobId này (tránh "giật" khi poll cập nhật)
    if (!panelJobId) return;
    if (busy) return;
    if (stagedCsvs.length > 0 || stagedInvoices.length > 0) return;
    if (uploadZoneCollapsed) return;
    if (lastAutoCollapsedJobIdRef.current === panelJobId) return;

    const extractionDone = !!panelExtraction && panelExtraction.status !== 'processing';
    const taxDone = !!panelTax && panelTax.status === 'done';
    if (extractionDone && taxDone) {
      setUploadZoneCollapsed(true);
      lastAutoCollapsedJobIdRef.current = panelJobId;
    }
  }, [
    panelJobId,
    busy,
    stagedCsvs.length,
    stagedInvoices.length,
    uploadZoneCollapsed,
    panelExtraction,
    panelTax,
  ]);

  const demoData = (() => {
    const csv = {
      filename: 'settlement_2026-04_shopee.csv',
      period: '2026-04',
      industry: 'Dịch vụ, xây dựng',
      revenue_raw: 850_000_000,
      platform_fees: 38_000_000,
      refunds: 12_000_000,
    };
    const docBase = {
      filename: 'CTKT_TMĐT_000601_SHP-2026.pdf',
      document_no: '000601',
      symbol: 'SHP/2026',
      issuer_name: 'CÔNG TY TNHH SHOPEE',
      issuer_tax_code: '0313654543',
      taxpayer_name: 'Nguyễn Văn Hùng',
      issue_date: '2026-03-01',
      revenue_reported: 850_000_000,
      withheld_gtgt: 8_500_000,
      withheld_tncn: 4_250_000,
      withheld_total: 12_750_000,
    };
    const doc =
      demoScenario === 'revenue_mismatch'
        ? { ...docBase, revenue_reported: 820_000_000 }
        : docBase;
    const systemWithheld =
      demoScenario === 'withheld_mismatch'
        ? { gtgt: 6_800_000, tncn: 3_400_000 }
        : { gtgt: 8_500_000, tncn: 4_250_000 };

    const deltaRevenue = Math.abs(csv.revenue_raw - doc.revenue_reported);
    const revenueMismatch = deltaRevenue >= 5_000_000 || (deltaRevenue / Math.max(csv.revenue_raw, 1)) >= 0.05;
    const totalWithheldSystem = systemWithheld.gtgt + systemWithheld.tncn;
    const deltaWithheld = Math.abs(doc.withheld_total - totalWithheldSystem);
    const withheldTol = Math.max(50_000, 0.02 * Math.max(doc.withheld_total, totalWithheldSystem, 1));
    const withheldMismatch = deltaWithheld >= withheldTol;

    return {
      csv,
      doc,
      systemWithheld,
      totalWithheldSystem,
      deltaRevenue,
      revenueMismatch,
      deltaWithheld,
      withheldMismatch,
    };
  })();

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
    const sid = searchParams.get('store_id');
    if (!sid || stores.length === 0) return;
    if (!stores.some((s) => s.id === sid)) return;
    setSelectedStoreId(sid);
    try {
      window.localStorage.setItem('scaify_active_store_id', sid);
    } catch {
      /* ignore */
    }
  }, [searchParams, stores]);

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

  const num = (v: unknown): number => {
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const panelCsv = panelExtraction?.csv_result as Record<string, unknown> | undefined;
  const panelOcr = panelExtraction?.ocr_result as (Record<string, unknown> & Partial<ECommerceWithholdingDocument>) | undefined;

  const panelCsvData = panelCsv?.data as Record<string, unknown> | undefined;
  const panelCsvSummary = panelCsvData?.summary as Record<string, unknown> | undefined;

  const panelIndustryRaw =
    typeof panelCsv?.industry === 'string' && panelCsv.industry !== 'N/A' ? panelCsv.industry : '—';
  const panelIndustry =
    panelIndustryRaw === 'goods'
      ? 'Phân phối, hàng hóa'
      : panelIndustryRaw === 'services'
        ? 'Dịch vụ, xây dựng'
        : panelIndustryRaw === 'manufacturing'
          ? 'Sản xuất, vận tải'
          : panelIndustryRaw === 'other'
            ? 'Kinh doanh khác'
            : panelIndustryRaw;

  const panelRevenueCsv = num(
    (panelCsvSummary?.revenue_raw as { sum?: unknown } | undefined)?.sum ?? panelCsv?.revenue_raw
  );
  const panelFeesCsv = num(
    (panelCsvSummary?.platform_fees as { sum?: unknown } | undefined)?.sum ?? panelCsv?.platform_fees
  );
  const panelRefundsCsv = num(
    (panelCsvSummary?.refunds as { sum?: unknown } | undefined)?.sum ?? panelCsv?.refunds
  );

  const panelOcrNested = panelOcr?.data as Record<string, unknown> | undefined;
  const panelRevenueDoc = num(
    panelOcr?.revenue_reported ??
      panelOcrNested?.revenue_reported ??
      panelOcrNested?.revenue ??
      panelOcrNested?.subtotal
  );
  const panelWhGtgt = num(
    panelOcr?.withheld_gtgt ??
      panelOcrNested?.withheld_gtgt ??
      panelOcrNested?.vat_tax ??
      panelOcrNested?.vat_amount
  );
  const panelWhTncn = num(
    panelOcr?.withheld_tncn ??
      panelOcrNested?.withheld_tncn ??
      panelOcrNested?.pit_tax ??
      panelOcrNested?.pit_amount
  );
  let panelWhTotal = num(panelOcr?.withheld_total ?? panelOcrNested?.withheld_total ?? panelOcrNested?.total_tax);
  if (panelWhTotal <= 0 && (panelWhGtgt > 0 || panelWhTncn > 0)) panelWhTotal = panelWhGtgt + panelWhTncn;

  const panelIssueDate =
    typeof panelOcr?.issue_date === 'string'
      ? panelOcr.issue_date
      : typeof panelOcrNested?.issue_date === 'string'
        ? (panelOcrNested.issue_date as string)
        : '—';
  const panelMst =
    typeof panelOcr?.issuer_tax_code === 'string' && panelOcr.issuer_tax_code !== 'N/A'
      ? panelOcr.issuer_tax_code
      : typeof panelOcrNested?.withholding_org_tax_code === 'string'
        ? (panelOcrNested.withholding_org_tax_code as string)
        : '—';
  const panelWarnings =
    Array.isArray((panelOcr as { warnings?: unknown } | undefined)?.warnings)
      ? ((panelOcr as { warnings: string[] }).warnings ?? [])
      : [];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-8"
    >
      <div className="mb-6 sm:mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-outline-variant/60 bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-base">{demoPreview ? '🧪' : '📄'}</span>
            <div>
              <p className="text-xs font-bold text-on-surface">
                {demoPreview ? 'Đang xem trước dữ liệu đối soát (Demo)' : 'Xem trước luồng khi có dữ liệu'}
              </p>
              <p className="text-[11px] text-outline">
                {demoPreview ? 'Dùng để hình dung luồng CSV → chứng từ → đối soát → xác nhận.' : 'Bật demo để xem dữ liệu mẫu.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {demoPreview && (
              <>
                <span className="text-[11px] font-bold text-outline">Kịch bản:</span>
                <button
                  type="button"
                  onClick={() => setDemoScenario('match')}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                    demoScenario === 'match'
                      ? 'bg-primary text-white'
                      : 'bg-white border border-outline-variant text-outline hover:border-primary hover:text-primary'
                  }`}
                >
                  Khớp
                </button>
                <button
                  type="button"
                  onClick={() => setDemoScenario('revenue_mismatch')}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                    demoScenario === 'revenue_mismatch'
                      ? 'bg-primary text-white'
                      : 'bg-white border border-outline-variant text-outline hover:border-primary hover:text-primary'
                  }`}
                >
                  Lệch doanh thu
                </button>
                <button
                  type="button"
                  onClick={() => setDemoScenario('withheld_mismatch')}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                    demoScenario === 'withheld_mismatch'
                      ? 'bg-primary text-white'
                      : 'bg-white border border-outline-variant text-outline hover:border-primary hover:text-primary'
                  }`}
                >
                  Lệch thuế KH
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setDemoPreview((v) => !v);
                setDemoExplainOpen(false);
                setDemoCorrectionOpen(false);
              }}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                demoPreview
                  ? 'bg-amber-200 text-amber-800 hover:bg-amber-300'
                  : 'bg-white border border-outline-variant text-outline hover:border-primary hover:text-primary'
              }`}
            >
              {demoPreview ? 'Tắt xem trước' : 'Xem trước dữ liệu đối soát'}
            </button>
          </div>
        </div>

        <h2 className="mb-2 font-display text-2xl font-bold sm:text-3xl">
          Dữ liệu và đối soát
        </h2>
        <p className="text-sm leading-relaxed text-outline sm:text-base">
          Tải CSV từ sàn và chứng từ khấu trừ thuế TMĐT để hệ thống trích xuất, đối soát và gợi ý chỗ cần xác nhận
          trước khi lập hồ sơ tháng.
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
                    Chọn CSV từ sàn
                  </Button>
                  <Button type="button" variant="outline" disabled={busy} onClick={pickInvoice}>
                    <ImageIcon className="size-4" />
                    Chọn chứng từ (PDF/ảnh)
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
                    { label: 'CSV từ sàn', icon: FileText },
                    { label: 'Ảnh chứng từ', icon: ImageIcon },
                    { label: 'PDF chứng từ', icon: FileCheck },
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

          <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-outline">CSV từ sàn</p>
            <p className="mt-1 text-xs text-outline">
              Dùng để lấy doanh thu, phí sàn và hoàn trả theo kỳ.
            </p>
            {demoPreview ? (
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Tệp</span>
                  <span className="font-mono text-xs">{demoData.csv.filename}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Kỳ</span>
                  <span className="font-mono text-xs">{demoData.csv.period}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Ngành</span>
                  <span className="font-mono text-xs">{demoData.csv.industry}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Doanh thu gộp (CSV)</span>
                  <span className="font-mono font-semibold text-on-surface">{formatVnd(demoData.csv.revenue_raw)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Phí sàn (CSV)</span>
                  <span className="font-mono">{formatVnd(demoData.csv.platform_fees)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Hoàn trả (CSV)</span>
                  <span className="font-mono">{formatVnd(demoData.csv.refunds)}</span>
                </li>
              </ul>
            ) : panelJobId && panelCsv ? (
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Ngành hàng</span>
                  <span className="font-mono">{panelIndustry}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Doanh thu gộp (CSV)</span>
                  <span className="font-mono font-semibold text-on-surface">{formatVnd(panelRevenueCsv)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Phí sàn (CSV)</span>
                  <span className="font-mono">{formatVnd(panelFeesCsv)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Hoàn trả (CSV)</span>
                  <span className="font-mono">{formatVnd(panelRefundsCsv)}</span>
                </li>
              </ul>
            ) : (
              <p className="mt-3 text-sm text-outline">
                {panelJobId ? 'Đang chờ trích xuất CSV…' : 'Hoàn tất một phiên xử lý để xem số liệu CSV.'}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-outline">Chứng từ khấu trừ thuế TMĐT</p>
            <p className="mt-1 text-xs text-outline">
              Dùng để đọc doanh thu trên chứng từ và số thuế GTGT/TNCN đã khấu trừ.
            </p>
            {demoPreview ? (
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Tệp</span>
                  <span className="font-mono text-xs">{demoData.doc.filename}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Số chứng từ</span>
                  <span className="font-mono text-xs">{demoData.doc.document_no}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Ký hiệu</span>
                  <span className="font-mono text-xs">{demoData.doc.symbol}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Tổ chức khấu trừ</span>
                  <span className="max-w-[220px] truncate text-right font-mono text-xs">
                    {demoData.doc.issuer_name} — MST {demoData.doc.issuer_tax_code}
                  </span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Người nộp thuế</span>
                  <span className="font-mono text-xs">{demoData.doc.taxpayer_name}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Ngày chứng từ</span>
                  <span className="font-mono text-xs">{demoData.doc.issue_date}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Doanh thu trên chứng từ</span>
                  <span className="font-mono font-semibold text-on-surface">{formatVnd(demoData.doc.revenue_reported)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Thuế GTGT (khấu trừ)</span>
                  <span className="font-mono">{formatVnd(demoData.doc.withheld_gtgt)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Thuế TNCN (khấu trừ)</span>
                  <span className="font-mono">{formatVnd(demoData.doc.withheld_tncn)}</span>
                </li>
                <li className="flex justify-between gap-2 border-t border-outline-variant/60 pt-2">
                  <span className="text-outline">Tổng thuế đã khấu trừ</span>
                  <span className="font-mono font-semibold text-on-surface">{formatVnd(demoData.doc.withheld_total)}</span>
                </li>
              </ul>
            ) : panelJobId && panelOcr ? (
              <ul className="mt-3 space-y-2 text-sm">
                {panelWarnings.length > 0 && (
                  <li className="mb-2 rounded-lg border border-amber-200 bg-amber-50/90 px-2 py-1.5 text-xs text-amber-950">
                    <span className="font-bold">OCR/VLM: </span>
                    {panelWarnings.slice(0, 2).join(' · ')}
                  </li>
                )}
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Doanh thu trên chứng từ</span>
                  <span className="font-mono font-semibold text-on-surface">{formatVnd(panelRevenueDoc)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Thuế GTGT (khấu trừ)</span>
                  <span className="font-mono">{formatVnd(panelWhGtgt)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Thuế TNCN (khấu trừ)</span>
                  <span className="font-mono">{formatVnd(panelWhTncn)}</span>
                </li>
                <li className="flex justify-between gap-2 border-t border-outline-variant/60 pt-2">
                  <span className="text-outline">Tổng thuế đã khấu trừ</span>
                  <span className="font-mono font-semibold text-on-surface">{formatVnd(panelWhTotal)}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">Ngày chứng từ</span>
                  <span className="font-mono text-xs">{panelIssueDate}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span className="text-outline">MST tổ chức KTT</span>
                  <span className="max-w-[160px] truncate font-mono text-xs">{panelMst}</span>
                </li>
              </ul>
            ) : (
              <p className="mt-3 text-sm text-outline">
                {panelJobId ? 'Đang chờ OCR/VLM…' : 'Hoàn tất một phiên xử lý để xem kết quả chứng từ.'}
              </p>
            )}
          </div>

          {panelJobId && (
            <UploadReviewPanel
              jobId={panelJobId}
              busy={busy}
              onExplain={(code) => openExplain(code ?? null)}
              refreshKey={reviewRefreshKey}
              hideSourceCards
              onData={({ extraction, tax }) => {
                setPanelExtraction(extraction);
                setPanelTax(tax);
              }}
            />
          )}
          <div className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-outline">
              Lịch sử phiên
            </p>
            <p className="mt-1 text-xs text-outline">
              Danh sách tất cả phiên xử lý nằm ở Lịch sử phiên.
            </p>
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => onNavigate?.('history')}
                disabled={!onNavigate}
              >
                Mở Lịch sử phiên
              </Button>
            </div>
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
                  <strong>CSV từ sàn</strong> (doanh thu, phí sàn, hoàn trả).
                </span>
              </li>
              <li className="flex gap-2.5">
                <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>
                  <strong>PDF/ảnh chứng từ khấu trừ TMĐT</strong> — hệ thống sẽ trích xuất và đối soát theo phiên.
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
        </div>
      </div>

      <ExplainTaxModal
        open={explainOpen}
        onClose={() => setExplainOpen(false)}
        jobId={actionJobId}
        highlightCode={explainCode}
        onSuaDuLieu={() => setCorrectionOpen(true)}
      />
      <CorrectionModal
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        jobId={actionJobId}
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
