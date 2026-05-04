import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import DashboardLayout from './layout/DashboardLayout';
import PublicLayout from './layout/PublicLayout';
import LandingPage from './pages/public/LandingPage';
import NewsPage from './pages/public/NewsPage';
import AboutPage from './pages/public/AboutPage';
import WelcomeModal from './components/WelcomeModal';

import Home from './pages/Home';
import Shops from './pages/Shops';
import Upload from './pages/Upload';
import History from './pages/History';
import Compliance from './pages/Compliance';
import Audit from './pages/Audit';
import MonthlyReport from './pages/MonthlyReport';
import YearEnd from './pages/YearEnd';
import type { AuthUser } from './api/types';

const AUTH_USER_KEY = 'scaify.auth.user';
const ACTIVE_PAGE_KEY = 'scaify.dashboard.activePage';
const DASHBOARD_PAGE_IDS = new Set([
  'home',
  'shops',
  'upload',
  'history',
  'compliance',
  'reports',
  'audit',
  'yearend',
]);
const PAGE_ID_TO_SLUG: Record<string, string> = {
  home: 'Home',
  shops: 'Shops',
  upload: 'Upload',
  history: 'History',
  compliance: 'Compliance',
  reports: 'Reports',
  audit: 'Audit',
  yearend: 'YearEnd',
};
const PAGE_SLUG_TO_ID = Object.fromEntries(
  Object.entries(PAGE_ID_TO_SLUG).map(([id, slug]) => [slug.toLowerCase(), id])
) as Record<string, string>;

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    localStorage.removeItem(AUTH_USER_KEY);
    return null;
  }
}

function readStoredPage(): string {
  try {
    const page = localStorage.getItem(ACTIVE_PAGE_KEY);
    return page && DASHBOARD_PAGE_IDS.has(page) ? page : 'home';
  } catch {
    return 'home';
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => readStoredUser());
  const [activePage, setActivePage] = useState(() => readStoredPage());
  const isLoggedIn = Boolean(currentUser);
  const location = useLocation();
  const navigate = useNavigate();

  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  useEffect(() => {
    localStorage.setItem(ACTIVE_PAGE_KEY, activePage);
  }, [activePage]);

  useEffect(() => {
    const match = location.pathname.match(/^\/app\/([^/]+)/i);
    if (!match) return;
    const page = PAGE_SLUG_TO_ID[decodeURIComponent(match[1]).toLowerCase()];
    if (page && page !== activePage) {
      setActivePage(page);
    }
  }, [activePage, location.pathname]);

  const dashboardPath = (page: string) => `/app/${PAGE_ID_TO_SLUG[page] ?? PAGE_ID_TO_SLUG.home}`;

  const handleLogin = (user: AuthUser) => {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    localStorage.setItem(ACTIVE_PAGE_KEY, 'home');
    setCurrentUser(user);
    setActivePage('home');
    setShowWelcomeModal(true);
    navigate(dashboardPath('home'));
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(ACTIVE_PAGE_KEY);
    setCurrentUser(null);
    setActivePage('home');
    navigate('/');
  };

  const handleDashboardNavigate = (page: string) => {
    if (!DASHBOARD_PAGE_IDS.has(page)) return;
    setActivePage(page);
    navigate(dashboardPath(page));
  };

  const renderDashboardContent = () => {
    switch (activePage) {
      case 'home':
        return <Home onNavigate={handleDashboardNavigate} currentUser={currentUser} />;
      case 'shops':
        return <Shops currentUser={currentUser} />;
      case 'upload':
        return <Upload currentUser={currentUser} onNavigate={handleDashboardNavigate} />;
      case 'history':
        return <History currentUser={currentUser} />;
      case 'compliance':
        return <Compliance currentUser={currentUser} onNavigate={handleDashboardNavigate} />;
      case 'reports':
        return <MonthlyReport currentUser={currentUser} />;
      case 'audit':
        return <Audit currentUser={currentUser} />;
      case 'yearend':
        return <YearEnd currentUser={currentUser} />;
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
              Trang <strong className="uppercase text-primary/60">{activePage}</strong> sẽ sớm ra mắt.
            </p>
            <button
              type="button"
              onClick={() => handleDashboardNavigate('home')}
              className="mt-10 rounded-xl bg-primary/10 px-8 py-3 text-xs font-bold uppercase tracking-widest text-primary transition-all hover:bg-primary hover:text-white"
            >
              Quay về trang chủ
            </button>
          </div>
        );
    }
  };

  const dashboardSlugMatch = location.pathname.match(/^\/app\/([^/]+)/i);
  const dashboardPageFromPath = dashboardSlugMatch
    ? PAGE_SLUG_TO_ID[decodeURIComponent(dashboardSlugMatch[1]).toLowerCase()]
    : null;
  const hasInvalidDashboardSlug = Boolean(dashboardSlugMatch && !dashboardPageFromPath);

  return (
    <Routes>
      <Route path="/" element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="about" element={<AboutPage />} />
      </Route>

      <Route
        path="/login"
        element={isLoggedIn ? <Navigate to="/app/Home" replace /> : <Login onLogin={handleLogin} />}
      />
      
      <Route
        path="/register"
        element={isLoggedIn ? <Navigate to="/app/Home" replace /> : <Register onRegistered={handleLogin} />}
      />

      <Route
        path="/app"
        element={<Navigate to={isLoggedIn ? "/app/Home" : "/login"} replace />}
      />

      <Route
        path="/app/:pageSlug"
        element={
          !isLoggedIn ? (
            <Navigate to="/login" replace />
          ) : hasInvalidDashboardSlug ? (
            <Navigate to="/app/Home" replace />
          ) : (
            <>
              <DashboardLayout
                activeId={activePage}
                onNavigate={handleDashboardNavigate}
                currentUser={currentUser}
                onLogout={handleLogout}
              >
                {renderDashboardContent()}
              </DashboardLayout>
              <WelcomeModal 
                isOpen={showWelcomeModal}
                onClose={() => setShowWelcomeModal(false)}
                user={currentUser}
                onNavigate={handleDashboardNavigate}
              />
            </>
          )
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
