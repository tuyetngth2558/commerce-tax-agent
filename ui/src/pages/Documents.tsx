import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Archive,
  Download,
  ExternalLink,
  FolderOpen,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';
import { getDocuments, getStores, resolvePublicFileUrl } from '../api/client';
import type { AuthUser, DocumentItem, StoreSummary } from '../api/types';
import {
  DOCUMENT_TYPE_OPTIONS,
  SOURCE_CHANNEL_OPTIONS,
  STATUS_OPTIONS,
} from '../lib/documentArchiveFilters';

const PAGE_SIZE = 25;

const selectClass =
  'min-h-11 w-full rounded-xl border border-outline-variant bg-white px-3 text-sm text-on-surface outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/5';

type DocumentsProps = {
  currentUser?: AuthUser | null;
  onNavigate?: (id: string, search?: string) => void;
};

function timeLabel(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  const t = d.getTime();
  return Number.isNaN(t) ? '—' : d.toLocaleString('vi-VN');
}

function fileKindLabel(kind?: string | null): string {
  const k = String(kind ?? '').toLowerCase();
  if (k === 'csv') return 'CSV';
  if (k === 'pdf') return 'PDF';
  if (k === 'image') return 'Ảnh';
  return k ? k : '—';
}

export default function Documents({ currentUser, onNavigate }: DocumentsProps) {
  const [searchParams] = useSearchParams();
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [rows, setRows] = useState<DocumentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [period, setPeriod] = useState('');
  const [storeId, setStoreId] = useState('');
  const [documentType, setDocumentType] = useState('');
  const [status, setStatus] = useState('');
  const [sourceChannel, setSourceChannel] = useState('');
  const [offset, setOffset] = useState(0);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    const p = searchParams.get('period');
    const sid = searchParams.get('store_id');
    const dt = searchParams.get('document_type');
    const st = searchParams.get('status');
    const sc = searchParams.get('source_channel');
    if (p !== null) setPeriod(p);
    if (sid !== null) setStoreId(sid);
    if (dt !== null) setDocumentType(dt);
    if (st !== null) setStatus(st);
    if (sc !== null) setSourceChannel(sc);
  }, [searchParams]);

  useEffect(() => {
    let alive = true;
    void getStores(currentUser?.id)
      .then((data) => {
        if (alive) setStores(data.stores);
      })
      .catch(() => {
        if (alive) setStores([]);
      });
    return () => {
      alive = false;
    };
  }, [currentUser?.id]);

  useEffect(() => {
    setOffset(0);
  }, [period, storeId, documentType, status, sourceChannel]);

  useEffect(() => {
    if (!currentUser?.id) {
      setRows([]);
      setTotal(0);
      setLoading(false);
      setError(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    void getDocuments({
      user_id: currentUser.id,
      store_id: storeId || undefined,
      period: period.trim() || undefined,
      document_type: documentType || undefined,
      status: status || undefined,
      source_channel: sourceChannel || undefined,
      limit: PAGE_SIZE,
      offset,
    })
      .then((data) => {
        if (!alive) return;
        setRows(data.documents);
        setTotal(data.total);
      })
      .catch((err: Error) => {
        if (!alive) return;
        setError(err.message);
        setRows([]);
        setTotal(0);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [
    currentUser?.id,
    storeId,
    period,
    documentType,
    status,
    sourceChannel,
    offset,
    refreshNonce,
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageIndex = Math.floor(offset / PAGE_SIZE) + 1;

  const resetFilters = () => {
    setPeriod('');
    setStoreId('');
    setDocumentType('');
    setStatus('');
    setSourceChannel('');
  };

  const openFile = (doc: DocumentItem) => {
    const url = resolvePublicFileUrl(doc.file_url);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  const emptyHint = useMemo(() => {
    if (!currentUser?.id) return 'Đăng nhập để xem hồ sơ.';
    return 'Chưa có chứng từ trong kỳ lọc này. Thử đổi bộ lọc hoặc tải dữ liệu mới.';
  }, [currentUser?.id]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-4 border-b border-outline-variant pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FolderOpen size={28} strokeWidth={2} />
          </div>
          <div>
            <p className="font-display text-[10px] font-black uppercase tracking-[0.2em] text-outline">
              Kho lưu trữ
            </p>
            <h1 className="font-display text-2xl font-black tracking-tight text-on-surface md:text-3xl">
              Hồ sơ / Chứng từ
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-outline">
              Các file đã upload, đã đối soát và đã xác nhận — lọc theo kỳ, shop, loại và trạng thái. Đây không thay thế
              trang <strong className="text-on-surface">Tải dữ liệu</strong> (chỉ dùng để gửi file mới).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            className="gap-2"
            onClick={() => setRefreshNonce((n) => n + 1)}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Làm mới
          </Button>
          <Button type="button" variant="primary" className="gap-2" onClick={() => onNavigate?.('upload')}>
            <UploadCloud size={16} />
            Tải dữ liệu
          </Button>
        </div>
      </header>

      <section className="rounded-2xl border border-outline-variant bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Archive size={18} className="text-primary" />
          <h2 className="font-display text-sm font-bold text-on-surface">Bộ lọc</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Input
            label="Kỳ"
            name="period"
            placeholder="VD: 04/2026 hoặc 2026"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="ml-1 text-[10px] font-display font-bold uppercase tracking-widest text-outline">
              Shop
            </label>
            <select
              className={selectClass}
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
            >
              <option value="">Tất cả cửa hàng</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.store_name || s.store_code || s.id}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="ml-1 text-[10px] font-display font-bold uppercase tracking-widest text-outline">
              Loại chứng từ
            </label>
            <select
              className={selectClass}
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
            >
              {DOCUMENT_TYPE_OPTIONS.map((o) => (
                <option key={o.value || 'all'} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="ml-1 text-[10px] font-display font-bold uppercase tracking-widest text-outline">
              Trạng thái
            </label>
            <select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value || 'all'} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="ml-1 text-[10px] font-display font-bold uppercase tracking-widest text-outline">
              Nguồn
            </label>
            <select
              className={selectClass}
              value={sourceChannel}
              onChange={(e) => setSourceChannel(e.target.value)}
            >
              {SOURCE_CHANNEL_OPTIONS.map((o) => (
                <option key={o.value || 'all'} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <Button type="button" variant="secondary" block onClick={resetFilters}>
              Xóa lọc
            </Button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm">
        {loading && rows.length === 0 ? (
          <p className="p-10 text-center text-outline">Đang tải hồ sơ…</p>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface text-outline/40">
              <Archive size={32} />
            </div>
            <div>
              <p className="font-display text-base font-bold text-on-surface">Chưa có dữ liệu</p>
              <p className="mt-1 max-w-md text-sm text-outline">{emptyHint}</p>
            </div>
            <Button type="button" variant="primary" className="gap-2" onClick={() => onNavigate?.('upload')}>
              <UploadCloud size={16} />
              Đến Tải dữ liệu
            </Button>
          </div>
        ) : (
          <Table bare className="min-w-[960px]">
            <TableHead>
              <TableRow className="border-b border-outline-variant bg-surface/50 hover:bg-surface/50">
                <TableHeaderCell>Tên file</TableHeaderCell>
                <TableHeaderCell>Shop</TableHeaderCell>
                <TableHeaderCell>Kỳ</TableHeaderCell>
                <TableHeaderCell>Loại</TableHeaderCell>
                <TableHeaderCell>Nguồn</TableHeaderCell>
                <TableHeaderCell>Trạng thái</TableHeaderCell>
                <TableHeaderCell>Định dạng</TableHeaderCell>
                <TableHeaderCell>Upload</TableHeaderCell>
                <TableHeaderCell>Xác nhận</TableHeaderCell>
                <TableHeaderCell className="text-right">Thao tác</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="max-w-[220px]">
                    <span className="line-clamp-2 text-xs font-semibold text-on-surface">
                      {doc.filename ?? doc.id}
                    </span>
                    {doc.tags && doc.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {doc.tags.slice(0, 3).map((t) => (
                          <Badge key={t} variant="outline" className="font-mono text-[9px] normal-case">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs">
                    {doc.store_name || doc.store_id || '—'}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-outline">{doc.period ?? '—'}</TableCell>
                  <TableCell className="max-w-[160px] text-xs">{doc.document_type}</TableCell>
                  <TableCell className="text-xs text-outline">{doc.source_channel}</TableCell>
                  <TableCell>
                    <Badge variant="default" className="normal-case">
                      {doc.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{fileKindLabel(doc.file_kind)}</TableCell>
                  <TableCell className="font-mono text-[11px] text-outline">{timeLabel(doc.uploaded_at)}</TableCell>
                  <TableCell className="font-mono text-[11px] text-outline">{timeLabel(doc.confirmed_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary disabled:text-outline"
                        onClick={() => openFile(doc)}
                        disabled={!resolvePublicFileUrl(doc.file_url)}
                        title={!resolvePublicFileUrl(doc.file_url) ? 'Chưa có URL file' : 'Mở file'}
                      >
                        <ExternalLink size={14} />
                        Mở
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary disabled:text-outline"
                        onClick={() => openFile(doc)}
                        disabled={!resolvePublicFileUrl(doc.file_url)}
                      >
                        <Download size={14} />
                        Tải
                      </button>
                      {doc.job_id ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-outline hover:text-primary"
                          onClick={() => {
                            const qs = new URLSearchParams();
                            if (doc.store_id) qs.set('store_id', doc.store_id);
                            qs.set('job_id', doc.job_id!);
                            onNavigate?.('upload', qs.toString());
                          }}
                        >
                          Phiên
                        </button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {total > 0 && (
          <div className="flex flex-col gap-3 border-t border-outline-variant bg-surface/30 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <span className="text-center text-[11px] font-bold uppercase tracking-widest text-outline sm:text-left">
              {total} chứng từ · Trang {pageIndex}/{pageCount}
            </span>
            <div className="flex justify-center gap-2 sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                disabled={offset <= 0 || loading}
                onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
              >
                Trước
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={offset + PAGE_SIZE >= total || loading}
                onClick={() => setOffset((o) => o + PAGE_SIZE)}
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-outline-variant border-l-4 border-l-primary bg-white p-4 text-sm text-outline">
        <p className="font-display font-bold text-on-surface">Gợi ý</p>
        <p className="mt-1 leading-relaxed">
          Cần xem dòng thời gian phiên xử lý? Mở{' '}
          <button
            type="button"
            className="font-bold text-primary underline decoration-primary/30 underline-offset-2 hover:text-primary/80"
            onClick={() => onNavigate?.('history')}
          >
            Lịch sử phiên
          </button>
          . Checklist cuối năm:{' '}
          <button
            type="button"
            className="font-bold text-primary underline decoration-primary/30 underline-offset-2 hover:text-primary/80"
            onClick={() => onNavigate?.('yearend')}
          >
            Tổng quan thuế cuối năm
          </button>
          .
        </p>
      </div>
    </motion.div>
  );
}
