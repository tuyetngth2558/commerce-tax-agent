import { ArrowRight, BookOpen, CheckSquare, FileText, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';

const ARTICLES = [
  {
    tag: 'Hướng dẫn',
    title: 'Cách đối soát dữ liệu giao dịch',
    desc: 'Hiểu nhanh logic đối soát giữa dữ liệu bán hàng và chứng cứ giao dịch, và vì sao Scaify không coi ảnh/PDF là chi phí.',
    icon: FileText,
    href: '/about',
    date: '10/05/2026',
  },
  {
    tag: 'Checklist',
    title: 'Checklist hồ sơ tháng trước khi gửi kế toán',
    desc: 'Các bước tối thiểu để shop tự rà soát dữ liệu, giảm sai lệch và tránh thiếu file.',
    icon: CheckSquare,
    href: '/about',
    date: '08/05/2026',
  },
  {
    tag: 'Cảnh báo',
    title: 'Khi nào một cảnh báo thực sự cần xử lý ngay?',
    desc: 'Phân biệt cảnh báo ngưỡng, cảnh báo lệch dữ liệu và cảnh báo chỉ để theo dõi.',
    icon: ShieldAlert,
    href: '/about',
    date: '05/05/2026',
  },
  {
    tag: 'Kiến thức',
    title: 'Scaify khác gì Excel và khác gì kế toán?',
    desc: 'Giải thích ngắn gọn vai trò của Scaify như một lớp kiểm soát trước kê khai.',
    icon: BookOpen,
    href: '/about',
    date: '01/05/2026',
  },
  {
    tag: 'Sản phẩm',
    title: 'Compliance score dùng để làm gì trong dashboard?',
    desc: 'Cách Scaify dùng score nội bộ để ưu tiên shop cần kiểm tra trước.',
    icon: TrendingUp,
    href: '/about',
    date: '28/04/2026',
  },
  {
    tag: 'Cập nhật',
    title: 'Bộ luật và rule engine được cập nhật như thế nào?',
    desc: 'Theo dõi cách Scaify bổ sung rule, cảnh báo và tài liệu tham chiếu theo thời gian.',
    icon: Sparkles,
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
              className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-3xl border border-outline-variant/30 bg-on-surface shadow-md transition-transform hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#1a1535] via-[#2d265c] to-primary" />
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,white,transparent_55%)]" />
              <div className="relative p-6 text-white">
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
