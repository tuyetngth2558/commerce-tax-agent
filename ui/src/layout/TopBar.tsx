import { Bell, Menu, Search, Settings } from 'lucide-react';
import { Input } from '../components/ui/Input';
import type { AuthUser } from '../api/types';

interface TopBarProps {
  onMenuClick?: () => void;
  onSidebarToggle?: () => void;
  sidebarCollapsed?: boolean;
  currentUser?: AuthUser | null;
}

export default function TopBar({
  onMenuClick,
  onSidebarToggle,
  sidebarCollapsed = false,
  currentUser,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex w-full items-center justify-between gap-3 border-b border-outline-variant bg-white/80 px-3 py-3 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          className="shrink-0 rounded-lg p-2 text-outline hover:bg-surface lg:hidden"
          aria-label="Mở menu"
        >
          <Menu className="size-5" />
        </button>
        <button
          type="button"
          onClick={onSidebarToggle}
          className="hidden shrink-0 rounded-lg p-2 text-outline transition-colors hover:bg-surface hover:text-primary lg:inline-flex"
          aria-label={sidebarCollapsed ? 'Hiện sidebar' : 'Ẩn sidebar'}
          title={sidebarCollapsed ? 'Hiện sidebar' : 'Ẩn sidebar'}
        >
          <Menu className="size-5" />
        </button>
        <div className="hidden min-w-0 flex-1 sm:block sm:max-w-md lg:max-w-sm xl:max-w-md">
          <Input
            type="search"
            placeholder="Tìm kiếm dữ liệu..."
            leftIcon={<Search />}
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <button
          type="button"
          className="relative rounded-full p-2 text-outline transition-colors hover:bg-surface"
        >
          <Bell className="size-5" />
          <span className="absolute right-1.5 top-1.5 size-2 rounded-full border-2 border-white bg-red-500" />
        </button>
        <button
          type="button"
          className="hidden rounded-full p-2 text-outline transition-colors hover:bg-surface sm:block"
        >
          <Settings className="size-5" />
        </button>
        <div className="mx-1 hidden h-8 w-px bg-outline-variant sm:block" />
        <div className="flex items-center gap-2">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-bold text-on-surface">
              {currentUser?.full_name ?? 'Người dùng'}
            </p>
            <p className="text-[10px] text-outline">
              {currentUser?.role === 'admin' ? 'Quản trị viên' : 'Người dùng'}
            </p>
          </div>
          <div className="size-8 shrink-0 overflow-hidden rounded-full border border-outline-variant">
            <img
              src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop"
              alt=""
              className="size-full object-cover"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
