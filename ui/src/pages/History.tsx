import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ArrowRight, Brain, ChevronLeft, ChevronRight, Eye, Filter } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { auditLogFileUrl, getAuditLogs } from '../api/client';
import type { AuditLogSummary, AuthUser } from '../api/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';

type HistoryProps = {
  currentUser?: AuthUser | null;
};

function auditStatus(action?: string | null) {
  if (action === 'upload_processed') return 'synced';
  if (action?.toLowerCase().includes('error')) return 'error';
  return 'processing';
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function fileKindForLog(doc: AuditLogSummary): 'csv' | 'invoice' | null {
  const value = doc.new_value ?? {};
  if (stringValue(value.invoice_url)) return 'invoice';
  if (stringValue(value.csv_url)) return 'csv';
  return null;
}

function fileLabelForLog(doc: AuditLogSummary): string {
  const value = doc.new_value ?? {};
  const invoiceUrl = stringValue(value.invoice_url);
  if (invoiceUrl) return invoiceUrl.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Ảnh';
  if (stringValue(value.csv_url)) return 'CSV';
  return '-';
}

function jobIdForLog(doc: AuditLogSummary): string {
  const value = doc.new_value ?? {};
  return stringValue(value.job_id) ?? doc.id;
}

export default function History({ currentUser }: HistoryProps) {
  const [logs, setLogs] = useState<AuditLogSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAuditLogs(currentUser?.id);
      setLogs(data.audit_logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu từ database.');
    } finally {
      setLoading(false);
    }
  };

  const viewFile = (doc: AuditLogSummary) => {
    const kind = fileKindForLog(doc);
    if (!kind) {
      setError('Phiên này chưa có file CSV/PDF/ảnh để xem.');
      return;
    }
    window.open(auditLogFileUrl(doc.id, kind, currentUser?.id), '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    void refetch();
  }, [currentUser?.id]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 sm:space-y-8"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="mb-2 font-display text-2xl font-bold text-on-surface sm:text-3xl">
            Lịch sử phiên xử lý
          </h1>
          <p className="text-sm leading-relaxed text-outline">
            Các lần tải lên và xử lý trên backend. Bấm Xem để mở file CSV, PDF hoặc ảnh tương ứng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button size="md" variant="outline" className="gap-2" onClick={() => void refetch()}>
            <Filter size={16} />
            Làm mới
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Không kết nối được API: {error}. Hãy chạy backend cổng 8000 và kiểm tra proxy Vite.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm sm:rounded-3xl">
        {loading && logs.length === 0 ? (
          <p className="p-8 text-center text-outline">Đang tải...</p>
        ) : logs.length === 0 ? (
          <p className="p-8 text-center text-outline">Chưa có phiên nào. Vào Tải dữ liệu để gửi file.</p>
        ) : (
          <Table bare className="min-w-[720px]">
            <TableHead>
              <TableRow className="border-b border-outline-variant bg-surface/50 hover:bg-surface/50">
                <TableHeaderCell>Mã phiên</TableHeaderCell>
                <TableHeaderCell>Tệp</TableHeaderCell>
                <TableHeaderCell>Loại</TableHeaderCell>
                <TableHeaderCell>Trạng thái</TableHeaderCell>
                <TableHeaderCell className="text-right">Thao tác</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-mono text-xs text-outline">
                    {jobIdForLog(doc).slice(0, 8)}...
                  </TableCell>
                  <TableCell className="max-w-[240px] truncate font-medium">
                    {doc.action ?? 'audit_log'}
                  </TableCell>
                  <TableCell className="text-sm text-outline">
                    {fileLabelForLog(doc)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={auditStatus(doc.action)} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-3">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary transition-colors hover:text-primary/75 disabled:text-outline"
                        onClick={() => viewFile(doc)}
                        disabled={!fileKindForLog(doc)}
                      >
                        <Eye size={14} /> Xem
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="flex flex-col gap-3 border-t border-outline-variant bg-surface/30 px-4 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-outline sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-5">
          <span className="text-center sm:text-left">Tổng {logs.length} phiên</span>
          <div className="flex justify-center gap-2 sm:justify-end">
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-outline shadow-sm transition-all hover:text-primary"
              disabled
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-xl bg-primary text-white shadow-md"
            >
              1
            </button>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-outline shadow-sm transition-all hover:text-primary"
              disabled
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="relative flex flex-col gap-4 overflow-hidden rounded-xl border border-outline-variant border-l-4 border-l-primary bg-white p-4 sm:flex-row sm:items-start sm:p-5">
        <div className="pointer-events-none absolute right-0 top-0 p-5 opacity-5 transition-all duration-700 group-hover:scale-110">
          <Brain size={82} className="text-primary" />
        </div>
        <div className="relative z-10 rounded-xl bg-primary/10 p-3 text-primary">
          <Brain size={22} />
        </div>
        <div className="relative z-10 flex-1">
          <h4 className="mb-1.5 font-display text-base font-bold text-primary">
            Gợi ý
          </h4>
          <p className="mb-3 max-w-2xl text-xs leading-relaxed text-outline sm:text-sm">
            Sau mỗi lần tải lên thành công, mở Điểm Tuân thủ hoặc Báo cáo Tháng để xem thuế và cảnh báo từ phiên mới nhất.
          </p>
          <button
            type="button"
            className="group/btn flex items-center gap-2 font-display text-[11px] font-black uppercase tracking-[0.2em] text-primary"
            onClick={() => void refetch()}
          >
            Làm mới danh sách
            <ArrowRight
              size={16}
              className="transition-transform group-hover/btn:translate-x-2"
            />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
