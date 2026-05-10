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
  Users,
} from 'lucide-react';
import Logo from '../components/Logo';
import { Button } from '../components/ui/Button';
import type { AuthUser } from '../api/types';

export const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: LayoutDashboard },
  { id: 'shops', label: 'Quản lý cửa hàng', icon: Store },
  { id: 'upload', label: 'Tải dữ liệu', icon: UploadCloud },
  { id: 'documents', label: 'Hồ sơ / Chứng từ', icon: FolderOpen },
  { id: 'reports', label: 'Báo cáo Tháng', icon: FileText },
  { id: 'yearend', label: 'Hồ sơ cuối năm', icon: Package },
  { id: 'compliance', label: 'Điểm tuân thủ', icon: ShieldCheck },
  { id: 'audit', label: 'Nhật ký Kiểm toán', icon: ListOrdered },
  { id: 'history', label: 'Lịch sử phiên', icon: History },
];

export const ADMIN_NAV_ITEMS = [
  { id: 'adminHome', label: 'Admin Dashboard', icon: LayoutDashboard },
  { id: 'adminUsers', label: 'Quản lý người dùng', icon: Users },
  { id: 'adminRag', label: 'Nội dung Chatbot', icon: BookOpen },
  { id: 'adminFeedback', label: 'Quản lý Feedback', icon: MessageSquareText },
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
  const navItems = isAdmin ? ADMIN_NAV_ITEMS : NAV_ITEMS;
  const homeId = isAdmin ? 'adminHome' : 'home';

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex -translate-x-full flex-col gap-2 border-r border-outline-variant bg-white/80 py-6 backdrop-blur-lg transition-[transform,width,padding] duration-200 ease-out ${
        collapsed ? 'w-20 px-3 lg:translate-x-0' : 'w-64 px-4 lg:translate-x-0'
      } ${mobileOpen ? 'translate-x-0' : ''}`}
    >
      <div
        className={`mb-6 flex cursor-pointer items-center gap-3 px-2 ${collapsed ? 'justify-center' : ''}`}
        onClick={() => onNavigate(homeId)}
        onKeyDown={(event) => event.key === 'Enter' && onNavigate(homeId)}
        role="button"
        tabIndex={0}
      >
        <Logo className={`${collapsed ? 'h-9 max-w-[44px]' : 'h-10 max-w-[72px]'} w-auto shrink-0`} />
        <div className={`min-w-0 ${collapsed ? 'hidden' : ''}`}>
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
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-lg py-2.5 text-left font-display text-[13px] tracking-wide transition-all ${
                  collapsed ? 'justify-center px-0' : 'px-3'
                } ${
                  isActive
                    ? 'border-r-4 border-primary bg-white font-bold text-primary shadow-sm'
                    : 'text-outline hover:translate-x-0.5 hover:bg-white hover:text-primary'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-primary' : 'text-outline'} />
                <span className={collapsed ? 'hidden' : ''}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="mt-auto border-t border-outline-variant pt-6">
        {!isAdmin && !collapsed && (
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
          title={collapsed ? 'Đăng xuất' : undefined}
          className={`flex w-full items-center gap-3 py-2 font-display text-[13px] text-outline transition-colors hover:text-red-500 ${
            collapsed ? 'justify-center px-0' : 'px-3'
          }`}
        >
          <LogOut size={18} />
          <span className={collapsed ? 'hidden' : ''}>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
