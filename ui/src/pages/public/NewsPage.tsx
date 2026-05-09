import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const CARD_IMG_A = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80';
const CARD_IMG_B = 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80';
const CARD_IMG_C = 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80';

export default function NewsPage() {
  const newsItems = [
    { tag: 'TMĐT', title: 'Khi nào cần đối soát settlement theo tuần?', img: CARD_IMG_A, date: '10/05/2026' },
    { tag: 'Tuân thủ', title: 'Phân biệt “giải thích AI” và tư vấn pháp lý chính thức', img: CARD_IMG_B, date: '08/05/2026' },
    { tag: 'Vận hành', title: 'Checklist chứng từ trước kỳ khai thuế 2026', img: CARD_IMG_C, date: '05/05/2026' },
    { tag: 'Sản phẩm', title: 'Ra mắt tính năng: Tích hợp cảnh báo rủi ro 117/2025', img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80', date: '01/05/2026' },
    { tag: 'Thị trường', title: 'Làn sóng thanh tra thuế hộ kinh doanh thương mại điện tử', img: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1200&q=80', date: '28/04/2026' },
    { tag: 'Kinh nghiệm', title: 'Tại sao shop nghìn đơn vẫn báo lỗ khi quyết toán?', img: 'https://images.unsplash.com/photo-1554224154-26032ffc0d04?auto=format&fit=crop&w=1200&q=80', date: '20/04/2026' },
  ];

  return (
    <div className="bg-[#f7f6fb] py-16 sm:py-24 text-on-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">Tin tức & Góc nhìn</p>
          <h1 className="mt-4 font-display text-4xl font-black leading-[1.18] tracking-tight text-on-surface md:text-5xl">
            Cập nhật thị trường và <br/> chính sách thuế mới nhất
          </h1>
          <p className="mt-6 text-lg text-outline">
            Khám phá các phân tích chuyên sâu về đối soát thương mại điện tử, kinh nghiệm vận hành và cập nhật quy định để bảo vệ biên lợi nhuận của bạn.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {newsItems.map((item) => (
            <Link
              key={item.title}
              to="#"
              className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-2xl border border-outline-variant/30 bg-on-surface shadow-md transition-transform hover:-translate-y-1 hover:shadow-xl"
            >
              <img src={item.img} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a1535]/95 via-[#1a1535]/40 to-transparent" />
              <div className="relative p-6 text-white">
                <div className="flex items-center justify-between">
                  <span className="inline-block rounded-full bg-white/20 px-3 py-1 font-display text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
                    {item.tag}
                  </span>
                  <span className="text-[10px] text-white/75">{item.date}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold leading-snug group-hover:text-violet-200 transition-colors">{item.title}</h3>
                <span className="mt-4 inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-violet-200">
                  Đọc tiếp
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
