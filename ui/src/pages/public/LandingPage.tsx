import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useCallback, useState } from 'react';
import {
  ArrowRight, BarChart3, BookOpen, Check, FileSpreadsheet,
  HelpCircle, LayoutGrid, Lock, LineChart, PieChart, Shield, Sparkles,
  Store, Upload, Zap, Users, Info, Settings, Clock, CheckCircle2,
  AlertTriangle, RotateCcw, FileText, HeartHandshake, Target, CheckSquare
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

const HERO_IMG = 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=2000&q=80';

type ChartPeriod = 'week' | 'month' | 'quarter' | 'year';

const SHOP_CHART_META: { id: string; label: string; color: string }[] = [
  { id: 'a', label: 'Shop A', color: 'from-primary to-primary-container' },
  { id: 'b', label: 'Shop B', color: 'from-violet-500 to-indigo-600' },
  { id: 'c', label: 'Shop C', color: 'from-teal-500 to-emerald-600' },
];

const SHOP_HEIGHTS: Record<ChartPeriod, [number, number, number]> = {
  week: [72, 55, 68],
  month: [85, 62, 78],
  quarter: [70, 88, 65],
  year: [92, 75, 82],
};

const PERIOD_LABELS: Record<ChartPeriod, string> = {
  week: 'Tuần',
  month: 'Tháng',
  quarter: 'Quý',
  year: 'Năm',
};

function DashboardMock() {
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('month');
  const heights = SHOP_HEIGHTS[chartPeriod];

  return (
    <div className="relative mx-auto w-full max-w-lg hidden lg:block">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-primary/25 via-white/40 to-secondary/15 blur-2xl" aria-hidden />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-white/60 bg-white/95 shadow-[0_32px_90px_-24px_rgba(65,54,195,0.35)] backdrop-blur-sm"
      >
        <div className="flex items-center gap-2 border-b border-outline-variant/50 bg-gradient-to-r from-surface-container-low to-white px-4 py-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-red-400/90" />
            <span className="size-2.5 rounded-full bg-amber-400/90" />
            <span className="size-2.5 rounded-full bg-emerald-400/90" />
          </div>
          <p className="ml-2 font-display text-[10px] font-bold uppercase tracking-widest text-outline">
            Scaify · Bảng điều khiển
          </p>
        </div>
        <div className="grid gap-0 md:grid-cols-[88px_1fr]">
          <div className="hidden flex-col gap-2 border-r border-outline-variant/40 bg-surface-container-low/90 p-3 md:flex">
            <div className="rounded-lg bg-primary/12 p-2 text-primary shadow-sm">
              <PieChart className="mx-auto size-5" />
            </div>
            <div className="rounded-lg p-2 text-outline transition-colors hover:bg-white">
              <Upload className="mx-auto size-5" />
            </div>
            <div className="rounded-lg p-2 text-outline transition-colors hover:bg-white">
              <Store className="mx-auto size-5" />
            </div>
          </div>
          <div className="space-y-4 p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-xs font-bold text-outline">Báo cáo tháng 05/2026</p>
                <p className="text-lg font-bold tracking-tight text-on-surface">Compliance Score: 85/100</p>
              </div>
              <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Đã đồng bộ
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-primary/8 to-white p-4 shadow-sm">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-primary">
                  Doanh thu thuần
                </p>
                <p className="mt-1 text-[10px] text-outline">Sau khi trừ chi phí / hoàn</p>
                <p className="mt-2 font-display text-2xl font-black tabular-nums tracking-tight text-on-surface">
                  128,4 tr
                </p>
              </div>
              <div className="rounded-xl border-2 border-secondary/25 bg-gradient-to-br from-secondary/8 to-white p-4 shadow-sm">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-secondary">
                  Lệch dữ liệu
                </p>
                <p className="mt-1 text-[10px] text-outline">Dữ liệu bán hàng vs Chứng cứ</p>
                <p className="mt-2 font-display text-2xl font-black tabular-nums tracking-tight text-red-600">
                  2 Cảnh báo
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-amber-400/50 bg-amber-500/[0.06] p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[10px] font-bold uppercase tracking-wider text-amber-900">
                    Phát hiện bất thường
                  </p>
                  <p className="mt-1 text-[10px] leading-relaxed text-outline">
                    Dữ liệu tháng này đang lệch giữa nguồn bán hàng và chứng cứ giao dịch. Cần tải lại file liên quan để tính toán lại.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-outline-variant/50 bg-surface-container-low/80 p-3">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-on-surface">Trạng thái theo shop</span>
                </div>
                <BarChart3 className="size-4 shrink-0 text-primary" />
              </div>
              <div className="mb-3 flex flex-wrap gap-1">
                {(Object.keys(PERIOD_LABELS) as ChartPeriod[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setChartPeriod(p)}
                    className={`rounded-lg px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wide transition-colors ${
                      chartPeriod === p
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-white text-outline hover:bg-primary/10 hover:text-primary'
                    }`}
                  >
                    {PERIOD_LABELS[p]}
                  </button>
                ))}
              </div>
              <div className="flex h-[7rem] items-end justify-center gap-3 sm:gap-4 px-1 pt-1">
                {SHOP_CHART_META.map((shop, i) => {
                  const barPx = Math.max(28, Math.round((heights[i] / 100) * 104));
                  return (
                    <div key={shop.id} className="flex max-w-[4rem] flex-1 flex-col items-center gap-1">
                      <div
                        className={`w-full rounded-t-lg bg-gradient-to-t shadow-inner ${shop.color}`}
                        style={{ height: `${barPx}px` }}
                      />
                      <span className="text-center font-display text-[9px] font-bold uppercase tracking-wide text-outline">
                        {shop.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function LandingPage() {
  const scrollToFlow = useCallback(() => {
    document.getElementById('flow')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="bg-[#f7f6fb] text-on-surface overflow-hidden">
      {/* 1. Hero section */}
      <section id="hero" className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="" className="size-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1a1535]/95 via-[#2d265c]/95 to-primary/80" />
        </div>
        <div className="relative mx-auto grid max-w-[85rem] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16 lg:px-8 lg:py-28">
          <div className="text-white">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 font-display text-xs font-bold uppercase tracking-[0.16em] backdrop-blur-sm"
            >
               <Sparkles className="size-4 text-amber-200" />
               Đối soát dữ liệu đa nguồn
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="font-display text-4xl font-black leading-[1.2] tracking-tight md:text-5xl lg:text-[3.5rem] xl:text-6xl flex flex-col"
            >
              <span>Scaify</span>
              Đối soát thông minh
        
              <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">
              Quyết toán nhẹ tênh
              </span>
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-8 max-w-xl"
            >
              <p className="text-lg font-medium text-white/90 mb-4">Scaify giúp shop TMĐT:</p>
              <ul className="space-y-3">
                {[
                  'Gom dữ liệu từ nhiều nguồn (CSV, ảnh, PDF)',
                  'Đối soát chứng cứ giao dịch với doanh thu',
                  'Phát hiện lệch và thiếu dữ liệu theo kỳ',
                  'Theo dõi trạng thái hồ sơ theo tháng và theo kỳ',
                  'Sửa dữ liệu và kiểm tra nhanh trước khi kê khai',
                  'Chuẩn bị hồ sơ để tự khai hoặc bàn giao',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-3 text-white/80">
                    <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />
                    <span className="text-base">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap"
            >
              <Link to="/register" className="w-full sm:w-auto">
                <button type="button" className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-white px-8 py-4 font-display text-base font-bold text-primary shadow-xl transition-all hover:bg-violet-50 hover:opacity-90">
                  Dùng thử demo
                  <ArrowRight size={20} />
                </button>
              </Link>
              <button type="button" onClick={scrollToFlow} className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-white/50 bg-white/5 px-8 py-4 font-display text-base font-bold text-white backdrop-blur-sm transition-all hover:bg-white/15">
                Xem cách hoạt động
              </button>
            </motion.div>
          </div>
          <DashboardMock />
        </div>
      </section>

      {/* 2. Vấn đề của người bán */}
      <section className="py-20 sm:py-28 bg-white border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-3xl font-black tracking-tight text-on-surface md:text-4xl">
              Dữ liệu đang rải rác, rủi ro khó nhìn thấy
            </h2>
          </div>
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="bg-surface rounded-2xl p-8 border border-outline-variant/50">
                <h3 className="font-display text-xl font-bold mb-4 text-primary">Người bán TMĐT thường phải xử lý nhiều nguồn dữ liệu cùng lúc:</h3>
                <ul className="space-y-4">
                  {[
                    { icon: FileSpreadsheet, text: 'CSV/Excel từ website, Facebook, Zalo hoặc sàn nhỏ' },
                    { icon: Upload, text: 'Ảnh / PDF chứng cứ giao dịch' },
                    { icon: FileText, text: 'File báo cáo rời rạc từ các bộ phận' },
                    { icon: Clock, text: 'Lịch sử chỉnh sửa không được lưu lại' }
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-lg text-primary"><item.icon size={20} /></div>
                      <span className="text-outline font-medium">{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div>
              <div className="bg-red-50 rounded-2xl p-8 border border-red-100 h-full flex flex-col justify-center">
                <h3 className="font-display text-xl font-bold mb-6 text-red-700">Kết quả là bạn sẽ:</h3>
                <ul className="space-y-5">
                  {[
                    'Khó biết dữ liệu nào đúng',
                    'Khó biết đang lệch ở đâu',
                    'Khó theo dõi hồ sơ theo tháng',
                    'Khó chuẩn bị báo cáo cuối năm'
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <AlertTriangle className="size-6 text-red-500 shrink-0 mt-0.5" />
                      <span className="text-red-900 text-lg font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Scaify giải quyết gì & Định vị sản phẩm */}
      <section className="py-20 sm:py-28 bg-[#f7f6fb] border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-primary mb-4">Không chỉ là máy tính thuế</p>
            <h2 className="font-display text-4xl font-black tracking-tight text-on-surface md:text-5xl">
              Một nơi để hiểu toàn bộ dữ liệu <br className="hidden md:block"/> tài chính của shop
            </h2>
            <p className="mt-6 text-xl text-outline leading-relaxed">
              Scaify là lớp <strong className="text-primary">Đối soát & Kiểm soát thuế</strong> cho shop TMĐT - giúp dữ liệu sạch trước khi kê khai
            </p>
          </div>
          
          <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Thu thập dữ liệu', desc: 'Thu thập dữ liệu từ nhiều nguồn và chuẩn bị thành hồ sơ sẵn sàng cho cuối năm.' },
              { title: 'Đối soát tự động', desc: 'Đối soát dữ liệu bán hàng với chứng cứ giao dịch để tìm ra khác biệt.' },
              { title: 'Cảnh báo sớm', desc: 'Cảnh báo dữ liệu bất thường sớm và giải thích vì sao bị cảnh báo.' },
              { title: 'Chuẩn bị hồ sơ', desc: 'Cho phép người dùng sửa dữ liệu sai, tính lại ngay và chuẩn bị hồ sơ sẵn sàng cho kỳ kê khai.' }
            ].map((feature, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-outline-variant/40 hover:border-primary/30 transition-colors">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black font-display mb-4">
                  {i + 1}
                </div>
                <h3 className="text-lg font-bold font-display mb-2">{feature.title}</h3>
                <p className="text-sm text-outline leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Tính năng chính */}
      <section className="py-20 sm:py-28 bg-white border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-3xl font-black tracking-tight text-on-surface md:text-4xl">
              Những gì Scaify làm được
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[
              { title: '1. Upload dữ liệu', desc: 'Upload dữ liệu bán hàng và chứng cứ giao dịch trong một luồng.', icon: Upload },
              { title: '2. Đối soát tự động', desc: 'Hệ thống so sánh dữ liệu giữa nguồn bán hàng và chứng cứ để phát hiện lệch.', icon: CheckSquare },
              { title: '3. Thuế tham khảo', desc: 'Hiển thị doanh thu thuần, doanh thu quy đổi năm, GTGT, TNCN tham khảo và phần thuế đã ghi nhận.', icon: PieChart },
              { title: '4. Explain warnings', desc: 'Mỗi cảnh báo đều có giải thích ngắn gọn, dễ hiểu, có dữ liệu làm căn cứ.', icon: HelpCircle },
              { title: '5. Correction + recalculate', desc: 'Người dùng sửa dữ liệu sai, hệ thống tính lại ngay và cập nhật dashboard.', icon: RotateCcw },
              { title: '6. Monthly report', desc: 'Có báo cáo theo tháng để user quay lại theo dõi thường xuyên.', icon: BarChart3 },
              { title: '7. Mức sẵn sàng', desc: 'Cho biết hồ sơ đang ổn hay còn nhiều rủi ro cần xử lý.', icon: Shield },
              { title: '8. Audit log', desc: 'Lưu lại mọi thay đổi để dễ kiểm tra và đối chiếu.', icon: Lock },
            ].map((feat, idx) => (
              <div key={idx} className="bg-surface rounded-2xl p-6 border border-outline-variant/50 hover:shadow-md transition-shadow">
                <feat.icon className="size-8 text-primary mb-4" />
                <h3 className="font-display text-lg font-bold mb-2">{feat.title}</h3>
                <p className="text-sm text-outline leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Trợ lý giải thích căn cứ pháp lý */}
      <section className="py-20 sm:py-28 bg-[#f7f6fb] border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div>
              <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-primary mb-4">TRỢ LÝ GIẢI THÍCH CĂN CỨ</p>
              <h2 className="font-display text-3xl font-black tracking-tight text-on-surface md:text-4xl mb-6">
                Không chỉ biết <span className="text-primary">có lệch</span>,<br/>
                mà còn hiểu <span className="text-primary">vì sao</span>
              </h2>
              <p className="text-lg text-outline leading-relaxed mb-8">
                Mỗi cảnh báo, mỗi con số thuế đều có thể được giải thích bằng ngôn ngữ tự nhiên. 
                Hỏi trực tiếp hệ thống, nhận câu trả lời có căn cứ pháp lý — không cần đoán hay tra Google.
              </p>
              <div className="space-y-5">
                {[
                  { title: 'Hỏi bằng ngôn ngữ tự nhiên', desc: 'Gõ câu hỏi như đang hỏi bạn bè. Hệ thống hiểu và trả lời theo đúng ngữ cảnh hồ sơ của bạn.' },
                  { title: 'Giải thích cảnh báo & quy định áp dụng', desc: '"Tại sao tôi bị cảnh báo này?", "Thuế suất áp dụng là bao nhiêu?" — đều có giải thích kèm căn cứ pháp lý.' },
                  { title: 'Gắn với dữ liệu thực tế của shop', desc: 'Bot trả lời dựa trên dữ liệu shop, kỳ kê khai, chứng từ đã upload — không phải câu trả lời chung chung.' },
                  { title: 'Hỏi lại khi thiếu dữ kiện', desc: 'Nếu bạn hỏi "Trường hợp của tôi thì sao?" mà chưa đủ thông tin, bot sẽ hỏi lại ngắn gọn hoặc hiển thị form điền nhanh.' }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-4 p-4 rounded-xl bg-white border border-outline-variant/40 shadow-sm">
                    <div className="mt-1 shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black font-display text-sm">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="font-bold font-display text-base">{item.title}</h4>
                      <p className="text-sm text-outline mt-1">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="bg-white rounded-3xl p-8 border border-outline-variant/40 shadow-lg">
                <div className="flex items-center gap-3 border-b border-outline-variant/30 pb-4 mb-6">
                  <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center">
                    <BookOpen className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold">Trợ lý Scaify</p>
                    <p className="text-xs text-outline">Trả lời dựa trên căn cứ pháp lý</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-surface rounded-2xl p-4 rounded-bl-sm">
                    <p className="text-sm text-outline">Tôi bị cảnh báo lệch doanh thu tháng này, vì sao vậy?</p>
                  </div>
                  <div className="bg-primary/8 rounded-2xl p-4 rounded-br-sm ml-6">
                    <p className="text-sm text-on-surface font-medium mb-2">Cảnh báo lệch doanh thu tháng 05/2026</p>
                    <p className="text-sm text-outline mb-2">
                      Dữ liệu CSV ghi nhận 45.200.000 đ, nhưng tổng chứng từ chỉ 44.800.000 đ. Chênh lệch 400.000 đ (0.9%) nằm trong ngưỡng cho phép, nhưng bạn nên kiểm tra lại các giao dịch ngày 15-18/05.
                    </p>
                    <div className="text-xs text-primary font-medium">
                      Căn cứ: Nghị định 1-41/2026, Thông tư 40/2021/TT-BTC
                    </div>
                  </div>
                  <div className="bg-surface rounded-2xl p-4 rounded-bl-sm mt-2">
                    <p className="text-sm text-outline">Trường hợp của tôi có cần làm gì thêm không?</p>
                  </div>
                  <div className="bg-emerald-500/8 border border-emerald-200/50 rounded-2xl p-4 rounded-br-sm ml-6">
                    <p className="text-sm text-outline">
                      Mình cần thêm 2 thông tin để trả lời đúng trường hợp của bạn:
                    </p>
                    <ol className="mt-2 space-y-1 text-sm text-outline list-decimal list-inside">
                      <li>Shop đang bán trên nền tảng nào? Có chức năng thanh toán không?</li>
                      <li>Doanh thu 12 tháng gần nhất khoảng bao nhiêu?</li>
                    </ol>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-outline-variant/30">
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value="Nhập câu hỏi về cảnh báo, thuế suất, quy định..."
                      className="w-full rounded-xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm text-outline"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-primary font-bold text-sm cursor-default">Gửi</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Flow sử dụng */}
      <section id="flow" className="py-20 sm:py-28 bg-[#1a1535] text-white border-b border-outline-variant/30 relative">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl font-black tracking-tight md:text-4xl">
              Cách Scaify hoạt động
            </h2>
            <p className="mt-4 text-lg text-white/70">Một quy trình chuẩn mực, tự động hóa toàn bộ công sức thủ công.</p>
          </div>
          
          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-12 backdrop-blur-sm">
            <ol className="relative border-l-2 border-white/20 ml-4 md:ml-6 space-y-8">
              {[
                'Đăng nhập và Chọn shop',
                'Upload dữ liệu bán hàng và chứng cứ',
                'Hệ thống lưu lại dữ liệu & Đối soát',
                'Hệ thống báo rủi ro (Explain warnings)',
                'Người dùng sửa dữ liệu nếu cần',
                'Hệ thống tính lại tự động (Recalculate)',
                'Xem Monthly Report và Compliance Score',
                'Cuối năm xuất bộ hồ sơ tổng hợp'
              ].map((step, idx) => (
                <li key={idx} className="ml-8 md:ml-12 relative">
                  <span className="absolute -left-[2.85rem] md:-left-[3.85rem] flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-[#1a1535] rounded-full ring-4 ring-primary text-white font-black font-display text-lg">
                    {idx + 1}
                  </span>
                  <h3 className="text-xl md:text-2xl font-display font-bold pt-1 md:pt-2">{step}</h3>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 7. Lợi ích */}
      <section className="py-20 sm:py-28 bg-white border-b border-outline-variant/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-3xl font-black tracking-tight text-on-surface md:text-4xl">
              Scaify giúp bạn làm gì tốt hơn?
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              'Tiết kiệm thời gian đối soát thủ công',
              'Giảm lỗi nhập liệu',
              'Dễ hiểu dữ liệu và cảnh báo',
              'Có lịch sử để xem lại bất cứ lúc nào',
              'Có báo cáo rõ ràng để làm việc với kế toán',
              'Có hồ sơ hoàn chỉnh để chuẩn bị cuối năm'
            ].map((benefit, idx) => (
              <div key={idx} className="flex items-center gap-4 bg-surface p-6 rounded-2xl border border-outline-variant/40">
                <div className="bg-emerald-100 text-emerald-600 p-2 rounded-full shrink-0">
                  <Check className="size-6" />
                </div>
                <span className="font-medium text-on-surface text-lg">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Dành cho ai */}
      <section className="py-20 sm:py-28 bg-[#f7f6fb]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-3xl font-black tracking-tight text-on-surface md:text-4xl">
              Scaify phù hợp với ai?
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Chủ shop TMĐT', desc: 'Bán hàng trên nền tảng phi thanh toán (website, Facebook, Zalo...).', icon: Store },
              { title: 'Người quản lý', desc: 'Cần theo dõi dữ liệu tài chính hàng tháng chặt chẽ.', icon: LineChart },
              { title: 'Nhà bán hàng', desc: 'Cần hồ sơ rõ ràng, minh bạch để chủ động tuân thủ thuế.', icon: Target },
              { title: 'Kế toán / Dịch vụ thuế', desc: 'Cần dữ liệu sạch để xử lý và khai báo nhanh hơn.', icon: HeartHandshake }
            ].map((audience, idx) => (
              <div key={idx} className="bg-white rounded-3xl p-8 text-center border border-outline-variant/30 shadow-sm hover:shadow-xl transition-shadow duration-300">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6">
                  <audience.icon className="size-8" />
                </div>
                <h3 className="font-display text-xl font-bold mb-3">{audience.title}</h3>
                <p className="text-outline">{audience.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className="py-20 sm:py-32 bg-primary text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1554224154-26032ffc0d04?auto=format&fit=crop&w=2000&q=80')] opacity-10 mix-blend-overlay bg-cover bg-center" />
        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-4xl font-black tracking-tight md:text-5xl lg:text-6xl mb-6">
            Bắt đầu với Scaify ngay hôm nay
          </h2>
          <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto leading-relaxed">
            Upload dữ liệu, xem cảnh báo, sửa sai và theo dõi hồ sơ của bạn theo từng tháng.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <button type="button" className="inline-flex w-full sm:w-auto items-center justify-center rounded-2xl bg-white px-10 py-5 font-display text-lg font-bold text-primary shadow-xl transition-all hover:bg-violet-50">
                Dùng thử demo
              </button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto">
              <button type="button" className="inline-flex w-full sm:w-auto items-center justify-center rounded-2xl border-2 border-white/50 bg-white/10 px-10 py-5 font-display text-lg font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20">
                Xem cách hoạt động
              </button>
            </Link>
            <a href="mailto:support@scaify.app" className="w-full sm:w-auto text-white/70 hover:text-white font-medium px-4 py-4 underline underline-offset-4 text-center">
              Liên hệ team
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}