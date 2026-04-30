import { useState } from 'react';
import Login from './components/Login';
import DashboardLayout from './components/DashboardLayout';
import Home from './components/Home';
import Shops from './components/Shops';
import Upload from './components/Upload';
import History from './components/History';
import Compliance from './components/Compliance';
import Audit from './components/Audit';
import MonthlyReport from './components/MonthlyReport';
import YearEnd from './components/YearEnd';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activePage, setActivePage] = useState('home');

  if (!isLoggedIn) {
    return <Login onLogin={() => setIsLoggedIn(true)} onNavigate={setActivePage} />;
  }

  const renderContent = () => {
    switch (activePage) {
      case 'home':
        return <Home onNavigate={setActivePage} />;
      case 'shops':
        return <Shops />;
      case 'upload':
        return <Upload />;
      case 'history':
        return <History />;
      case 'compliance':
        return <Compliance />;
      case 'reports':
        return <MonthlyReport />;
      case 'audit':
        return <Audit />;
      case 'yearend':
        return <YearEnd />;
      default:
        return (
          <div className="flex h-full flex-col items-center justify-center py-20 text-center">
            <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-3xl border border-dashed border-primary/20 bg-primary/5 text-4xl text-primary/30">
              ?
            </div>
            <h2 className="mb-2 font-display text-2xl font-bold tracking-tighter text-outline">
              Đang phát triển
            </h2>
            <p className="text-sm italic text-outline/60">
              Trang{' '}
              <strong className="uppercase text-primary/60">{activePage}</strong>{' '}
              sẽ sớm ra mắt.
            </p>
            <button
              type="button"
              onClick={() => setActivePage('home')}
              className="mt-10 rounded-xl bg-primary/10 px-8 py-3 text-xs font-bold uppercase tracking-widest text-primary transition-all hover:bg-primary hover:text-white"
            >
              Quay về trang chủ
            </button>
          </div>
        );
    }
  };

  return (
    <DashboardLayout
      activeId={activePage}
      onNavigate={setActivePage}
      onLogout={() => setIsLoggedIn(false)}
    >
      {renderContent()}
    </DashboardLayout>
  );
}
