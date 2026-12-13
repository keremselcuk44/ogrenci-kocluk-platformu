// Sorumlu: Kenan — Giriş yapmış kullanıcı düzeni: rol bazlı yan menü + üst çubuk
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ROLE_LABELS, useAuth } from '../context/AuthContext';
import NotificationCenter from '../pages/chat/NotificationCenter';
import { NAV_BY_ROLE } from './navigation';
import PublicLayout from './PublicLayout';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const links = NAV_BY_ROLE[user?.role] || [];

  // Sayfa değişince mobil menü ve kullanıcı menüsü kapansın
  useEffect(() => {
    setSidebarOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // Kullanıcı menüsünün dışına tıklanınca kapansın
  useEffect(() => {
    const onClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="layout">
      <aside className={`nav ${sidebarOpen ? 'open' : ''}`}>
        <Link to="/" className="brand nav-brand">
          <span className="brand-logo">🎓</span>
          <span>KoçPlatform</span>
        </Link>

        <div className="nav-section-label">{ROLE_LABELS[user?.role]} Menüsü</div>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.to === '/panel'}>
            <span className="nav-icon">{l.icon}</span>
            {l.label}
          </NavLink>
        ))}

        <div className="nav-spacer" />
        <NotificationCenter key={user?.id} userId={user?.id} placement="sidebar" />
        <NavLink to="/profile">
          <span className="nav-icon">👤</span>
          Profilim
        </NavLink>
        <button type="button" className="nav-logout" onClick={handleLogout}>
          <span className="nav-icon">🚪</span>
          Çıkış Yap
        </button>
      </aside>

      {sidebarOpen && <div className="nav-backdrop" onClick={() => setSidebarOpen(false)} />}

      <div className="app-main">
        <header className="topbar">
          <button
            type="button"
            className="menu-toggle topbar-toggle"
            aria-label="Menüyü aç"
            onClick={() => setSidebarOpen(true)}
          >
            ☰
          </button>
          <div className="topbar-spacer" />

          <div className="user-menu" ref={userMenuRef}>
            <button type="button" className="user-menu-btn" onClick={() => setUserMenuOpen((v) => !v)}>
              <span className="avatar">{initials(user?.name)}</span>
              <span className="user-menu-text">
                <b>{user?.name}</b>
                <small>{ROLE_LABELS[user?.role] || user?.role}</small>
              </span>
              <span aria-hidden>▾</span>
            </button>
            {userMenuOpen && (
              <div className="user-menu-dropdown">
                <div className="user-menu-email">{user?.email}</div>
                <Link to="/profile">👤 Profilim</Link>
                <button type="button" onClick={handleLogout}>🚪 Çıkış Yap</button>
              </div>
            )}
          </div>
        </header>

        <main className="content">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}

// Herkese açık sayfa (ör. İlanlar): giriş yapan kullanıcı uygulama düzeninde,
// ziyaretçi ise site düzeninde görsün.
export function AdaptiveLayout() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <AppLayout />;
  return (
    <PublicLayout>
      <div className="site-container" style={{ padding: '32px 20px' }}>
        <Outlet />
      </div>
    </PublicLayout>
  );
}
