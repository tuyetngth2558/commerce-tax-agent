import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Calendar, Download, Filter, Layers, Printer, ShieldAlert, User } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { getAuditLogs } from '../api/client';
import type { AuditLogSummary, AuthUser } from '../api/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';

type AuditLogProps = {
  currentUser?: AuthUser | null;
};

export default function AuditLog({ currentUser }: AuditLogProps) {
  const [logs, setLogs] = useState<AuditLogSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    if (!currentUser?.id) {
      setLogs([]);
      setLoading(false);
      return () => {
        alive = false;
      };
    }

    void getAuditLogs(currentUser.id)
      .then((data) => {
        if (alive) setLogs(data.audit_logs);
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

  const entries = logs.map((log) => ({
    id: log.id,
    user: log.actor_name ?? log.actor_email ?? 'Hệ thống',
    role: log.actor_email ?? 'MongoDB audit log',
    action: log.action ?? 'UNKNOWN_ACTION',
    target: [log.entity_type, log.entity_id].filter(Boolean).join(': ') || 'Không rõ',
    time: log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : 'Không rõ thời gian',
  }));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <header className="mb-8 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
            Nhật ký Kiểm toán
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-outline">
            Hồ sơ có thể truy xuất, không thể thay đổi của tất cả các hành động quản trị và sửa đổi dữ liệu để tuân thủ doanh nghiệp.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <Button variant="outline" size="md" className="gap-2 text-xs uppercase tracking-widest">
            <Download size={16} /> Xuất CSV
          </Button>
          <Button variant="secondary" size="md" className="gap-2 text-xs uppercase tracking-widest">
            <Printer size={16} /> Tạo báo cáo
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-6 rounded-3xl border border-outline-variant bg-white/80 p-6 shadow-sm backdrop-blur-md">
        <div className="mr-4 flex items-center gap-2 text-outline">
          <Filter size={18} />
          <span className="text-[10px] font-black uppercase tracking-widest">Bộ lọc</span>
        </div>

        {[
          { label: 'Người dùng', icon: User, options: ['Tất cả', 'Người dùng nội bộ', 'Hệ thống AI'] },
          { label: 'Loại hành động', icon: Layers, options: ['Tất cả', 'Cập nhật đối soát', 'Xuất dữ liệu'] },
          { label: 'Thời gian', icon: Calendar, options: ['30 ngày qua', 'Quý 3/2023', 'Tùy chỉnh'] },
        ].map((f) => (
          <div key={f.label} className="group relative min-w-[200px]">
            <f.icon size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-outline transition-colors group-focus-within:text-primary" />
            <select className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-outline-variant bg-surface pl-11 pr-8 text-xs font-bold shadow-sm outline-none transition-all focus:ring-4 focus:ring-primary/5">
              {f.options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
        ))}

        <div className="ml-auto text-[10px] font-bold uppercase tracking-widest text-outline">
          {loading ? 'Đang tải nhật ký' : `${entries.length} bản ghi`}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-sm">
        {error && (
          <div className="m-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {!loading && !error && entries.length === 0 && (
          <div className="p-8 text-center text-sm text-outline">
            Chưa có audit log trong database.
          </div>
        )}
        {entries.length > 0 && (
          <Table bare className="min-w-[760px]">
            <TableHead>
              <TableRow className="border-b border-outline-variant bg-surface/50 hover:bg-surface/50">
                <TableHeaderCell>Người dùng</TableHeaderCell>
                <TableHeaderCell>Hành động</TableHeaderCell>
                <TableHeaderCell>Đối tượng thao tác</TableHeaderCell>
                <TableHeaderCell className="text-right">Thời gian</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-on-surface">{entry.user}</p>
                      <p className="truncate text-[11px] font-bold uppercase tracking-wider text-outline">{entry.role}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex rounded-lg border border-primary/10 bg-primary/5 px-2 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                      {entry.action}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[320px] truncate text-xs font-bold text-on-surface">
                    {entry.target}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-outline">
                    {entry.time}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="relative mt-8 overflow-hidden rounded-2xl border border-outline-variant bg-white p-5 sm:p-6">
        <div className="pointer-events-none absolute right-0 top-0 p-5 text-primary opacity-5 transition-transform duration-700 group-hover:scale-110">
          <ShieldAlert size={84} />
        </div>
        <div className="relative z-10 flex items-start gap-4">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-container text-white shadow-lg shadow-primary/20">
            <ShieldAlert size={22} />
          </div>
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-primary sm:text-lg">
              Thông tin Tuân thủ từ AI
            </h3>
            <p className="max-w-2xl text-xs leading-relaxed text-outline sm:text-sm">
              Chúng tôi đã phát hiện <strong className="text-on-surface">3 thay đổi quản trị liên tiếp</strong> đối với ngưỡng thuế GTGT trong vòng 24 giờ. Mô hình này thường xuất hiện trong quá trình chuyển đổi năm tài chính.
            </p>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:gap-3">
              <Button variant="secondary" size="sm" className="px-4 shadow-lg shadow-primary/10">
                Xem lại các mẫu
              </Button>
              <Button variant="outline" size="sm" className="px-4 text-outline">
                Bỏ qua
              </Button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
