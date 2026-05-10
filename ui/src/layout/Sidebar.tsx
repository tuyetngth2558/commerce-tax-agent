import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  HelpCircle,
  History,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  MessageSquareText,
  Package,
  ShieldCheck,
  Store,
  UploadCloud,
  FolderOpen,
} from 'lucide-react';
import Logo from '../components/Logo';
import { Button } from '../components/ui/Button';
import type { AuthUser } from '../api/types';

export const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: LayoutDashboard },
  { id: 'shops', label: 'Quản lý cửa hàng', icon: Store },
  { id: 'upload', label: 'Tải dữ liệu', icon: UploadCloud },
  { id: 'documents', label: 'Hồ sơ / Chứng từ', icon: FolderOpen },
  { id: 'history', label: 'Lịch sử phiên', icon: History },
  { id: 'compliance', label: 'Điểm tuân thủ', icon: ShieldCheck },
  { id: 'reports', label: 'Báo cáo Tháng', icon: FileText },
  { id: 'audit', label: 'Nhật ký Kiểm toán', icon: ListOrdered },
  { id: 'yearend', label: 'Tổng quan thuế cuối năm', icon: Package },
];

const ADMIN_NAV_ITEMS = [
  { id: 'adminRag', label: 'Quản lí nội dung chatbot', icon: BookOpen },
  { id: 'adminFeedback', label: 'Quản lí feedback', icon: MessageSquareText },
  { id: 'adminStats', label: 'Thống kê người dùng', icon: BarChart3 },
];

interface SidebarProps {
  activeId: string;
  onNavigate: (id: string, search?: string) => void;
  onLogout?: () => void;
  currentUser?: AuthUser | null;
  mobileOpen?: boolean;
  collapsed?: boolean;
}

export default function Sidebar({
  activeId,
  onNavigate,
  onLogout,
  currentUser,
  mobileOpen,
  collapsed = false,
}: SidebarProps) {
  const isAdmin = currentUser?.role === 'admin';
  const homeId = isAdmin ? 'adminRag' : 'home';

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-64 -translate-x-full flex-col gap-2 border-r border-outline-variant bg-white/80 px-4 py-6 backdrop-blur-lg transition-transform duration-200 ease-out ${
        collapsed ? 'lg:-translate-x-full' : 'lg:translate-x-0'
      } ${
        mobileOpen ? 'translate-x-0' : ''
      }`}
    >
      <div
        className="mb-6 flex cursor-pointer items-center gap-3 px-2"
        onClick={() => onNavigate(homeId)}
        onKeyDown={(e) => e.key === 'Enter' && onNavigate(homeId)}
        role="button"
        tabIndex={0}
      >
        <Logo className="h-10 w-auto max-w-[72px] shrink-0" />
        <div className="min-w-0">
          <h1 className="font-display text-lg font-black leading-tight tracking-tight text-primary">
            Scaify
          </h1>
          <p className="mt-0.5 font-display text-[9px] font-bold uppercase tracking-[0.18em] text-outline">
            Đối soát & Kiểm soát thuế
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-display text-[13px] tracking-wide transition-all ${
                  isActive
                    ? 'border-r-4 border-primary bg-white font-bold text-primary shadow-sm'
                    : 'text-outline hover:translate-x-0.5 hover:bg-white hover:text-primary'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-primary' : 'text-outline'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {isAdmin && (
          <div className="space-y-1 border-t border-outline-variant pt-4">
            <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.2em] text-outline">
              Admin
            </p>
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-display text-[13px] tracking-wide transition-all ${
                    isActive
                      ? 'border-r-4 border-primary bg-white font-bold text-primary shadow-sm'
                      : 'text-outline hover:translate-x-0.5 hover:bg-white hover:text-primary'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-primary' : 'text-outline'} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </nav>

      <div className="mt-auto border-t border-outline-variant pt-6">
        {!isAdmin && (
          <>
            <Button
              type="button"
              variant="primary"
              block
              className="mb-4 gap-2 text-sm shadow-md shadow-primary/15"
              onClick={() => onNavigate('upload')}
            >
              <ClipboardCheck size={18} />
              Đối soát &amp; kiểm tra
            </Button>
            <button
              type="button"
              className="flex w-full items-center gap-3 px-3 py-2 font-display text-[13px] text-outline transition-colors hover:text-primary"
            >
              <HelpCircle size={18} />
              <span>Hỗ trợ</span>
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 px-3 py-2 font-display text-[13px] text-outline transition-colors hover:text-red-500"
        >
          <LogOut size={18} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
