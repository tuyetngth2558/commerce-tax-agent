import { ArrowRight, BookOpen, CheckSquare, FileText, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';

const ARTICLES = [
  {
    tag: 'Kiến thức',
    title: 'Cảnh báo: Khi nào doanh thu chạm ngưỡng 1 tỷ VND/năm? (NĐ 1-41/2026)',
    desc: 'Hiểu rõ các mốc doanh thu chịu thuế và tại sao bạn cần theo dõi sát sao nếu bán hàng trên nền tảng không thanh toán.',
    icon: ShieldAlert,
    href: '/about',
    date: '10/05/2026',
  },
  {
    tag: 'Hướng dẫn',
    title: 'Cách Scaify dùng AI (OCR/VLM) đọc ảnh chuyển khoản và hóa đơn',
    desc: 'Khám phá công nghệ trích xuất dữ liệu tự động, giúp bạn không cần phải nhập tay từng con số.',
    icon: FileText,
    href: '/about',
    date: '08/05/2026',
  },
  {
    tag: 'Sản phẩm',
    title: 'Explain Tax: Hiểu rõ từng đồng thuế phải nộp',
    desc: 'Tính năng giải thích chi tiết tại sao bạn bị áp mức thuế này, trích dẫn luật và lý do không có bù trừ (non-payment scope).',
    icon: TrendingUp,
    href: '/about',
    date: '05/05/2026',
  },
  {
    tag: 'Checklist',
    title: 'Làm sao để đối soát khi không có settlement từ sàn?',
    desc: 'Quy trình 3 bước thu thập, đối soát sổ tự ghi và xử lý cảnh báo thiếu chứng từ một cách hiệu quả.',
    icon: CheckSquare,
    href: '/about',
    date: '01/05/2026',
  },
  {
    tag: 'Cảnh báo',
    title: 'Hệ thống cảnh báo 3 tầng: Dữ liệu, Đối soát và Ngưỡng doanh thu',
    desc: 'Tìm hiểu cách Scaify phát hiện dữ liệu thiếu, lệch số giữa CSV và chứng từ (từ 5 triệu), cùng cảnh báo ngưỡng 800tr - 1 tỷ.',
    icon: ShieldAlert,
    href: '/about',
    date: '28/04/2026',
  },
  {
    tag: 'Kiến thức',
    title: 'Scaify khác gì phần mềm kế toán (MISA, KiotViet)?',
    desc: 'Điền vào khoảng trống: chúng tôi tập trung đối soát doanh thu tự ghi và chuẩn bị hồ sơ trước khi giao cho kế toán.',
    icon: BookOpen,
    href: '/about',
    date: '20/04/2026',
  },
];

export default function NewsPage() {
  return (
    <div className="bg-[#f7f6fb] py-16 sm:py-24 text-on-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">Tin tức & Góc nhìn</p>
          <h1 className="mt-4 font-display text-4xl font-black leading-[1.18] tracking-tight text-on-surface md:text-5xl">
            Cập nhật thị trường và <br/> chính sách thuế mới nhất
          </h1>
          <p className="mt-6 text-lg text-outline leading-relaxed">
            Tài nguyên này tập trung vào đối soát dữ liệu giao dịch, checklist hồ sơ và cách hiểu các cảnh báo
            trong Scaify. Mục tiêu là giúp bạn biết nên kiểm tra gì trước khi kê khai hoặc gửi cho kế toán.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((item) => (
            <Link
              key={item.title}
              to={item.href}
              className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-3xl border border-outline-variant/30 bg-on-surface shadow-md transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/20"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#1a1535] via-[#2d265c] to-[#4338ca]" />
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,white,transparent_60%)] group-hover:opacity-40 transition-opacity duration-500" />
              <div className="relative p-6 text-white z-10">
                <div className="mb-6 flex items-start justify-between gap-3">
                  <span className="inline-block rounded-full bg-white/15 px-3 py-1 font-display text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
                    {item.tag}
                  </span>
                  <span className="text-[10px] text-white/70">{item.date}</span>
                </div>

                <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl bg-white/12 text-white/90 backdrop-blur-sm">
                  <item.icon className="size-6" />
                </div>

                <h3 className="font-display text-2xl font-bold leading-tight group-hover:text-amber-200 transition-colors">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/80">
                  {item.desc}
                </p>

                <span className="mt-6 inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-amber-200">
                  Xem hướng dẫn
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-16 rounded-3xl border border-outline-variant/40 bg-white p-8 shadow-sm">
          <div className="max-w-3xl">
            <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Vì sao có mục này?
            </p>
            <h2 className="mt-3 font-display text-2xl font-black tracking-tight text-on-surface">
              Scaify không chỉ là dashboard, mà còn là nơi giải thích cách vận hành
            </h2>
            <p className="mt-4 text-lg text-outline leading-relaxed">
              Mỗi bài viết ở đây nên giúp người dùng hiểu một trong ba việc: đối soát dữ liệu đúng hơn, đọc cảnh báo
              đúng hơn, hoặc chuẩn bị hồ sơ đúng hơn. Nếu nội dung nào không phục vụ một trong ba mục tiêu đó, nên
              bỏ hoặc gộp lại.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
