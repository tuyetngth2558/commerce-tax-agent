import { useEffect, useMemo, useState } from 'react';
import { Bell, BookOpen, Menu, MessageSquareText, Search, Settings, UserPlus } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { getAdminRagDocuments, getAdminUserFeedback, getAdminUsers } from '../api/client';
import type { AdminUser, AuthUser, RagDocument, UserFeedback } from '../api/types';

type AdminNotification = {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: 'feedback' | 'user' | 'rag';
};

const ADMIN_NOTIFICATION_EVENT = 'scaify.admin.notifications.refresh';

function notificationTime(value?: string | null): number {
  if (!value) return 0;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function formatNotificationTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Vừa xong';
  return date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

function buildAdminNotifications(
  feedback: UserFeedback[],
  users: AdminUser[],
  documents: RagDocument[]
): AdminNotification[] {
  return [
    ...[...feedback].sort((a, b) => notificationTime(b.created_at || b.updated_at) - notificationTime(a.created_at || a.updated_at)).slice(0, 6).map((item) => ({
      id: `feedback-${item.id}`,
      title: `Feedback mới từ ${item.user_name || 'người dùng'}`,
      detail: item.comment || item.feedback_type || 'Không có nội dung',
      time: item.created_at || item.updated_at || new Date().toISOString(),
      icon: 'feedback' as const,
    })),
    ...[...users].sort((a, b) => notificationTime(b.created_at || b.updated_at) - notificationTime(a.created_at || a.updated_at)).slice(0, 6).map((user) => ({
      id: `user-${user.id}`,
      title: `Người dùng mới: ${user.full_name || user.email || 'Chưa có tên'}`,
      detail: user.email || user.role || 'Tài khoản mới được tạo',
      time: user.created_at || user.updated_at || new Date().toISOString(),
      icon: 'user' as const,
    })),
    ...[...documents].sort((a, b) => notificationTime(b.updated_at || b.created_at) - notificationTime(a.updated_at || a.created_at)).slice(0, 6).map((doc) => ({
      id: `rag-${doc.id}`,
      title: 'Cập nhật nội dung chatbot thành công',
      detail: doc.title,
      time: doc.updated_at || doc.created_at || new Date().toISOString(),
      icon: 'rag' as const,
    })),
  ]
    .sort((a, b) => notificationTime(b.time) - notificationTime(a.time))
    .slice(0, 10);
}

interface TopBarProps {
  onMenuClick?: () => void;
  onSidebarToggle?: () => void;
  sidebarCollapsed?: boolean;
  currentUser?: AuthUser | null;
  activeId?: string;
}

export default function TopBar({
  onMenuClick,
  onSidebarToggle,
  sidebarCollapsed = false,
  currentUser,
  activeId = 'home',
}: TopBarProps) {
  const isAdmin = currentUser?.role === 'admin';
  const notificationStorageKey = `scaify.admin.notifications.read.${currentUser?.id ?? 'anonymous'}`;
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(notificationStorageKey) || '[]') as string[];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      setReadNotificationIds(JSON.parse(localStorage.getItem(notificationStorageKey) || '[]') as string[]);
    } catch {
      setReadNotificationIds([]);
    }
  }, [notificationStorageKey]);

  useEffect(() => {
    if (!isAdmin || !currentUser?.id) {
      setNotifications([]);
      return;
    }

    let alive = true;
    const loadNotifications = () => {
      Promise.all([
        getAdminUserFeedback(currentUser.id, 'all').then((data) => data.feedback).catch(() => []),
        getAdminUsers(currentUser.id).then((data) => data.users).catch(() => []),
        getAdminRagDocuments(currentUser.id).then((data) => data.documents).catch(() => []),
      ]).then(([feedback, users, documents]) => {
        if (!alive) return;
        setNotifications(buildAdminNotifications(feedback, users, documents));
      });
    };

    loadNotifications();
    const interval = window.setInterval(loadNotifications, 60000);
    window.addEventListener(ADMIN_NOTIFICATION_EVENT, loadNotifications);
    return () => {
      alive = false;
      window.clearInterval(interval);
      window.removeEventListener(ADMIN_NOTIFICATION_EVENT, loadNotifications);
    };
  }, [currentUser?.id, isAdmin]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !readNotificationIds.includes(item.id)).length,
    [notifications, readNotificationIds]
  );

  const openNotifications = () => {
    setNotificationsOpen((value) => !value);
  };

  const markNotificationRead = (id: string) => {
    if (readNotificationIds.includes(id)) return;
    const nextIds = [...readNotificationIds, id];
    setReadNotificationIds(nextIds);
    try {
      localStorage.setItem(notificationStorageKey, JSON.stringify(nextIds));
    } catch {
      // Ignore localStorage failures in private browsing.
    }
  };

  const NotificationIcon = ({ type }: { type: AdminNotification['icon'] }) => {
    if (type === 'feedback') return <MessageSquareText className="size-4" />;
    if (type === 'user') return <UserPlus className="size-4" />;
    return <BookOpen className="size-4" />;
  };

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
          className={`hidden shrink-0 rounded-lg p-2 text-outline transition-all duration-300 ease-out hover:bg-surface hover:text-primary active:scale-95 lg:inline-flex ${
            sidebarCollapsed ? 'bg-primary/10 text-primary shadow-sm shadow-primary/10' : ''
          }`}
          aria-label={sidebarCollapsed ? 'Hiện sidebar' : 'Ẩn sidebar'}
          title={sidebarCollapsed ? 'Hiện sidebar' : 'Ẩn sidebar'}
        >
          <Menu className={`size-5 transition-transform duration-300 ease-out ${sidebarCollapsed ? 'rotate-180 scale-95' : 'rotate-0 scale-100'}`} />
        </button>
        <div className="hidden min-w-0 flex-1 sm:block sm:max-w-md lg:max-w-sm xl:max-w-md">
          <Input
            type="search"
            placeholder="Tìm kiếm (sắp có)…"
            leftIcon={<Search />}
            disabled
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <div className="relative">
          <button
            type="button"
            className={`relative rounded-full p-2 text-outline transition-colors hover:bg-surface hover:text-primary ${
              notificationsOpen ? 'bg-primary/10 text-primary' : ''
            }`}
            title={isAdmin ? 'Thông báo' : '(Sắp có)'}
            onClick={isAdmin ? openNotifications : undefined}
          >
            <Bell className="size-5" />
            {isAdmin && unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black leading-4 text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {isAdmin && notificationsOpen && (
            <div className="absolute right-0 top-11 z-50 w-[320px] overflow-hidden rounded-2xl border border-outline-variant bg-white shadow-xl shadow-primary/10">
              <div className="flex items-center justify-between border-b border-outline-variant bg-slate-50 px-4 py-3">
                <p className="text-sm font-black text-on-surface">Thông báo</p>
                <span className="text-[10px] font-bold uppercase tracking-widest text-outline">{notifications.length} mục</span>
              </div>
              <div className="max-h-[360px] overflow-y-auto p-2">
                {notifications.length ? (
                  notifications.map((item) => {
                    const isUnread = !readNotificationIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => markNotificationRead(item.id)}
                        className={`flex w-full gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-slate-50 ${
                          isUnread ? 'bg-primary/5' : ''
                        }`}
                      >
                        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <NotificationIcon type={item.icon} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            {isUnread && <span className="size-1.5 shrink-0 rounded-full bg-red-500" />}
                            <p className="line-clamp-1 text-xs font-bold text-on-surface">{item.title}</p>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-outline">{item.detail}</p>
                          <p className="mt-1 text-[10px] font-medium text-outline/80">
                            {formatNotificationTime(item.time)} · {isUnread ? 'Chưa đọc' : 'Đã đọc'}
                          </p>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-4 py-8 text-center text-xs font-medium text-outline">Chưa có thông báo mới.</div>
                )}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          className="hidden rounded-full p-2 text-outline transition-colors hover:bg-surface sm:block"
          title="(Sắp có)"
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
