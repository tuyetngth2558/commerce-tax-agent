import { motion } from 'motion/react';
import { Download, Printer, Filter, User, Layers, Calendar, ChevronRight, Terminal, ShieldAlert, BadgeCheck } from 'lucide-react';
import { Button } from './ui/Button';

export default function AuditLog() {
  const entries = [
    { 
      id: 1, 
      user: 'Sarah Johnson', 
      role: 'Văn phòng CFO', 
      action: 'UPDATE_RECONCILIATION', 
      desc: 'Đã sửa đổi nghĩa vụ thuế GTGT cho quý 3-2023',
      target: 'Store_UK_#8842',
      time: '2023-10-24 14:32:11',
      diff: { before: '"tax_liability": 42050.00,\n"status": "pending_review"', after: '"tax_liability": 41820.50,\n"status": "verified"' },
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100'
    },
    { 
      id: 2, 
      user: 'Scaify AI Engine', 
      role: 'Tự động hóa Hệ thống', 
      action: 'CALCULATION_AUTO_SYNC', 
      desc: 'Đồng bộ hóa hàng loạt 1.200 giao dịch Shopify',
      target: 'Global_Transaction_Pipe',
      time: '2023-10-24 12:00:05',
      aiInfo: 'AI đã tự động điều chỉnh tỷ giá chuyển đổi tiền tệ từ 1.22 sang 1.24 dựa trên tỷ giá ấn định hàng ngày của ECB.',
      isSystem: true
    },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8"
    >
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 mb-8">
        <div className="space-y-4">
          <nav className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-outline">
            <span>Quản trị</span>
            <ChevronRight size={10} className="text-outline/40" />
            <span className="text-primary-container">An ninh & Tuân thủ</span>
          </nav>
          <h1 className="text-4xl font-display font-bold text-primary tracking-tighter">Nhật ký Kiểm toán</h1>
          <p className="text-outline max-w-xl leading-relaxed">Hồ sơ có thể truy xuất, không thể thay đổi của tất cả các hành động quản trị và sửa đổi dữ liệu để tuân thủ doanh nghiệp.</p>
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

      {/* Filters */}
      <div className="bg-white/80 backdrop-blur-md rounded-3xl p-6 border border-outline-variant shadow-sm flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2 text-outline mr-4">
          <Filter size={18} />
          <span className="text-[10px] font-black uppercase tracking-widest">Bộ lọc</span>
        </div>
        
        {[
          { label: 'Người dùng', icon: User, options: ['Tất cả', 'Người dùng nội bộ', 'Hệ thống AI'] },
          { label: 'Loại hành động', icon: Layers, options: ['Tất cả', 'Cập nhật đối soát', 'Xuất dữ liệu'] },
          { label: 'Thời gian', icon: Calendar, options: ['30 ngày qua', 'Quý 3/2023', 'Tùy chỉnh'] },
        ].map((f, i) => (
          <div key={i} className="relative group min-w-[200px]">
            <f.icon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors pointer-events-none" />
            <select className="w-full h-11 pl-11 pr-8 bg-surface border border-outline-variant rounded-xl text-xs font-bold shadow-sm outline-none focus:ring-4 focus:ring-primary/5 transition-all appearance-none cursor-pointer">
              {f.options.map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
        ))}

        <div className="ml-auto text-[10px] font-bold text-outline uppercase tracking-widest">
          Minh họa — nhật ký đầy đủ sẽ nối API sau
        </div>
      </div>

      {/* Timeline */}
      <div className="space-y-6">
        {entries.map((entry) => (
          <div key={entry.id} className={`bg-white rounded-3xl border-l-[8px] ${entry.isSystem ? 'border-l-primary/30 opacity-90' : 'border-l-primary'} border-y border-r border-outline-variant shadow-sm overflow-hidden group hover:shadow-md transition-all`}>
            <div className="p-8 flex flex-col lg:flex-row items-start lg:items-center gap-8">
              <div className="flex items-center gap-5 min-w-[240px]">
                {entry.avatar ? (
                  <div className="relative">
                    <img src={entry.avatar} className="w-14 h-14 rounded-2xl object-cover shadow-inner" alt={entry.user} />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-4 border-white rounded-full"></div>
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-surface flex items-center justify-center border border-outline-variant text-primary shadow-inner">
                    <Terminal size={24} />
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-on-surface leading-tight text-base group-hover:text-primary transition-colors">{entry.user}</h4>
                  <p className="text-[11px] font-bold text-outline uppercase tracking-wider">{entry.role}</p>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-2 py-1 bg-primary/5 text-primary font-mono text-[9px] font-black rounded-lg border border-primary/10 uppercase tracking-widest">{entry.action}</span>
                  </div>
                  <p className="text-sm font-medium text-on-surface/80 leading-relaxed">{entry.desc}</p>
                </div>
                <div className="flex flex-col justify-center">
                  <span className="text-[9px] font-black text-outline uppercase tracking-[0.2em] mb-1">Đối tượng tác động</span>
                  <p className="text-xs font-bold text-on-surface">{entry.target}</p>
                </div>
              </div>

              <div className="text-right min-w-[200px]">
                <span className="font-mono text-xs text-outline tabular-nums">{entry.time}</span>
              </div>
            </div>

            {/* Expanded Details */}
            <div className="px-8 pb-8 flex flex-col lg:flex-row gap-8">
              <div className="lg:ml-[76px] flex-1">
                {entry.diff ? (
                  <div className="bg-surface rounded-2xl border border-outline-variant/30 p-6">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <span className="text-[9px] font-black text-outline uppercase tracking-[0.2em]">Trước</span>
                        <pre className="text-[11px] font-mono text-pink-600 leading-normal p-4 bg-pink-50/50 rounded-xl border border-pink-100/50 overflow-x-auto">
                          {entry.diff.before}
                        </pre>
                      </div>
                      <div className="space-y-3">
                        <span className="text-[9px] font-black text-outline uppercase tracking-[0.2em]">Sau</span>
                        <pre className="text-[11px] font-mono text-primary-container font-black leading-normal p-4 bg-primary/5 rounded-xl border border-primary/20 overflow-x-auto">
                          {entry.diff.after}
                        </pre>
                      </div>
                    </div>
                  </div>
                ) : entry.aiInfo ? (
                  <div className="flex items-center gap-4 bg-primary/5 p-4 rounded-2xl border border-primary/10 italic">
                    <div className="p-2 bg-white rounded-lg text-primary shadow-sm">
                      <BadgeCheck size={18} />
                    </div>
                    <p className="text-xs text-primary-container leading-relaxed">{entry.aiInfo}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* AI Insight */}
      <div className="mt-12 bg-white rounded-3xl border border-outline-variant p-10 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-primary group-hover:scale-110 transition-transform duration-700 pointer-events-none">
          <ShieldAlert size={120} />
        </div>
        <div className="flex items-start gap-8 relative z-10">
          <div className="w-16 h-16 bg-primary-container rounded-2xl flex items-center justify-center text-white shadow-xl shadow-primary/20">
            <ShieldAlert size={32} />
          </div>
          <div className="space-y-4">
            <h3 className="text-2xl font-display font-bold text-primary">Thông tin Tuân thủ từ AI</h3>
            <p className="text-outline max-w-2xl leading-relaxed">
              Chúng tôi đã phát hiện <strong className="text-on-surface">3 thay đổi quản trị liên tiếp</strong> đối với ngưỡng thuế GTGT trong vòng 24 giờ. Mặc dù được cho phép, mô hình này thường xảy ra trong quá trình chuyển đổi năm tài chính. Bạn có muốn tạo Báo cáo Tác động Tuân thủ cụ thể cho những thay đổi này không?
            </p>
            <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:gap-6">
              <Button variant="secondary" className="px-8 shadow-lg shadow-primary/10">
                Xem lại các mẫu
              </Button>
              <Button variant="outline" className="px-8 text-outline">
                Bỏ qua
              </Button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
