import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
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

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [activePage, setActivePage] = useState('home');
  const navigate = useNavigate();

  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  const handleLogin = (user: AuthUser) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    setShowWelcomeModal(true);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsLoggedIn(false);
    navigate('/');
  };

  const renderDashboardContent = () => {
    switch (activePage) {
      case 'home':
        return <Home onNavigate={setActivePage} currentUser={currentUser} />;
      case 'shops':
        return <Shops currentUser={currentUser} />;
      case 'upload':
        return <Upload currentUser={currentUser} />;
      case 'history':
        return <History currentUser={currentUser} />;
      case 'compliance':
        return <Compliance currentUser={currentUser} />;
      case 'reports':
        return <MonthlyReport currentUser={currentUser} />;
      case 'audit':
        return <Audit />;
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
    <Routes>
      <Route path="/" element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="about" element={<AboutPage />} />
      </Route>

      <Route
        path="/login"
        element={isLoggedIn ? <Navigate to="/app" replace /> : <Login onLogin={handleLogin} />}
      />
      
      <Route
        path="/register"
        element={isLoggedIn ? <Navigate to="/app" replace /> : <Register onRegistered={handleLogin} />}
      />

      <Route
        path="/app/*"
        element={
          isLoggedIn ? (
            <>
              <DashboardLayout
                activeId={activePage}
                onNavigate={setActivePage}
                currentUser={currentUser}
                onLogout={handleLogout}
              >
                {renderDashboardContent()}
              </DashboardLayout>
              <WelcomeModal 
                isOpen={showWelcomeModal}
                onClose={() => setShowWelcomeModal(false)}
                user={currentUser}
                onNavigate={setActivePage}
              />
            </>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
