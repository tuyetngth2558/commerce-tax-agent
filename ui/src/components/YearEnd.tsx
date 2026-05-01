import { motion } from 'motion/react';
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
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

const glass =
  'rounded-xl border border-outline-variant/80 bg-white/70 shadow-[0_4px_20px_rgba(26,22,77,0.06)] backdrop-blur-md';

export default function YearEnd() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-[1200px] space-y-8"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-primary sm:text-3xl">
            Bộ Hồ sơ Tuân thủ Cuối năm
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-outline">
            Tổng hợp KPI, danh mục hồ sơ và mức sẵn sàng kiểm toán theo thiết kế
            Scaify.
          </p>
        </div>
        <Badge>Năm Tài chính 2023</Badge>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        <div className={`${glass} flex flex-col justify-between p-5 sm:p-6`}>
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-secondary">
              Tổng doanh thu
            </p>
            <p className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
              $2,485,920.00
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs text-emerald-600">
              <TrendingUp className="size-3.5 shrink-0" />
              +14.2% so với năm ngoái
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
              $194,320.45
            </p>
            <p className="mt-2 text-xs text-outline">Nghĩa vụ ước tính</p>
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
              Cảnh báo đã xử lý
            </p>
            <p className="font-display text-2xl font-bold text-on-surface sm:text-3xl">
              128
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs text-emerald-600">
              <Check className="size-3.5 shrink-0" />
              100% sẵn sàng kiểm toán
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
              {[
                {
                  title: 'Đã đối soát 12 kỳ',
                  sub: 'Kết quả tạo gần nhất',
                  meta: 'DEC 2023',
                  done: true,
                },
                {
                  title: 'VAT Filings Consolidated',
                  sub: 'Kết quả tạo gần nhất',
                  meta: 'THÁNG 11 2023',
                  done: true,
                },
                {
                  title: 'Chứng từ chi phí',
                  sub: 'Kết quả tạo gần nhất',
                  meta: 'THÁNG 10 2023',
                  done: true,
                },
                {
                  title: 'Chứng nhận kiểm toán cuối cùng',
                  sub: 'Kết quả tạo gần nhất',
                  meta: 'ĐANG CHỜ',
                  done: false,
                },
              ].map((row) => (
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
                  Hồ sơ cuối năm của bạn{' '}
                  <strong className="text-primary">chính xác hơn 24%</strong> so
                  với năm ngoái. Hệ thống đã tự động phát hiện và sửa 14 sai lệch
                  nhỏ trong báo cáo VAT EU.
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
                  strokeDasharray={`${0.9 * 2 * Math.PI * 44} ${2 * Math.PI * 44}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="relative">
                <p className="text-4xl font-black text-on-surface">90%</p>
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
                <span className="font-bold text-emerald-600">Xuất sắc</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-[95%] rounded-full bg-emerald-500" />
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
                    BaoCao_QT23_BanNhap.pdf
                  </p>
                  <p className="text-[10px] text-outline">
                    12.4 MB • Đã tạo 2 giờ trước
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
