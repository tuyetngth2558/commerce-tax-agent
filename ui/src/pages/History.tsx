import { motion } from 'motion/react';
import { Filter, Eye, ChevronLeft, ChevronRight, Brain, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { jobStatusToSync } from '../lib/jobStatus';
import { useJobs } from '../hooks/useJobs';
import { reportDownloadUrl } from '../api/client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';

export default function History() {
  const { jobs, loading, error, refetch } = useJobs(12000);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 sm:space-y-8"
    >
      <div className="-mx-4 border-b border-outline-variant/30 bg-primary/5 px-4 py-8 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="mb-2 font-display text-3xl font-bold tracking-tighter text-primary sm:text-4xl">
              Lịch sử phiên xử lý
            </h1>
            <p className="text-sm text-outline sm:text-base">
              Các lần tải lên và xử lý trên backend (bộ nhớ phiên — khởi động lại máy chủ sẽ
              mất dữ liệu).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="md" variant="outline" className="gap-2" onClick={() => void refetch()}>
              <Filter size={16} />
              Làm mới
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Không kết nối được API: {error}. Hãy chạy backend cổng 8000 và kiểm tra proxy Vite.
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm sm:rounded-3xl">
        {loading && jobs.length === 0 ? (
          <p className="p-8 text-center text-outline">Đang tải…</p>
        ) : jobs.length === 0 ? (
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
              {jobs.map((doc) => (
                <TableRow key={doc.job_id}>
                  <TableCell className="font-mono text-xs text-outline">
                    {doc.job_id}
                  </TableCell>
                  <TableCell className="max-w-[240px] truncate font-medium">
                    {doc.filename ?? '—'}
                  </TableCell>
                  <TableCell className="text-sm text-outline">
                    {doc.file_kind ?? '—'}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={jobStatusToSync(doc.status)} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-3">
                      {doc.status === 'done' && (
                        <a
                          href={reportDownloadUrl(doc.job_id)}
                          download
                          className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary hover:underline"
                        >
                          <Eye size={14} /> Tải CSV báo cáo
                        </a>
                      )}
                      {doc.status === 'error' && doc.error && (
                        <span className="max-w-[200px] truncate text-[11px] text-red-600" title={doc.error}>
                          {doc.error}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="flex flex-col gap-3 border-t border-outline-variant bg-surface/30 px-4 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-outline sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-5">
          <span className="text-center sm:text-left">Tổng {jobs.length} phiên</span>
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

      <div className="relative flex flex-col gap-6 overflow-hidden rounded-2xl border border-outline-variant border-l-8 border-l-primary bg-white p-6 sm:flex-row sm:items-start sm:gap-8 sm:p-8">
        <div className="pointer-events-none absolute right-0 top-0 p-8 opacity-5 transition-all duration-700 group-hover:scale-110">
          <Brain size={120} className="text-primary" />
        </div>
        <div className="relative z-10 rounded-2xl bg-primary/10 p-4 text-primary">
          <Brain size={32} />
        </div>
        <div className="relative z-10 flex-1">
          <h4 className="mb-2 font-display text-lg font-bold text-primary">
            Gợi ý
          </h4>
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-outline">
            Sau mỗi lần tải lên thành công, mở <strong className="text-on-surface">Điểm Tuân thủ</strong> hoặc{' '}
            <strong className="text-on-surface">Báo cáo Tháng</strong> để xem thuế và cảnh báo từ phiên mới nhất.
          </p>
          <button
            type="button"
            className="group/btn flex items-center gap-2 font-display text-xs font-black uppercase tracking-[0.25em] text-primary"
            onClick={() => void refetch()}
          >
            Làm mới danh sách
            <ArrowRight
              size={18}
              className="transition-transform group-hover/btn:translate-x-2"
            />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
