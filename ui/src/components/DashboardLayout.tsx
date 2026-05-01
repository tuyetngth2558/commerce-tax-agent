import { useState, type ReactNode } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import FloatingActions from './FloatingActions';

interface DashboardLayoutProps {
  children: ReactNode;
  activeId: string;
  onNavigate: (id: string) => void;
  onLogout?: () => void;
}

export default function DashboardLayout({
  children,
  activeId,
  onNavigate,
  onLogout,
}: DashboardLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const closeMobile = () => setMobileNavOpen(false);
  const handleNav = (id: string) => {
    onNavigate(id);
    closeMobile();
  };

  return (
    <div className="min-h-screen bg-surface">
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Dong menu"
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
          onClick={closeMobile}
        />
      )}

      <Sidebar
        activeId={activeId}
        onNavigate={handleNav}
        onLogout={onLogout}
        mobileOpen={mobileNavOpen}
      />

      <div className="flex min-h-screen flex-col lg:ml-64">
        <TopBar onMenuClick={() => setMobileNavOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      <FloatingActions />

      <div className="pointer-events-none fixed bottom-0 right-0 -z-10 h-1/3 w-1/3 rounded-full bg-primary/5 blur-[120px]" />
      <div className="pointer-events-none fixed left-0 top-20 -z-10 h-1/4 w-1/4 rounded-full bg-primary/5 blur-[100px] lg:left-64" />
    </div>
  );
}
