// Sorumlu: Kenan — Ziyaretçi (giriş yapmamış) düzeni: üst menü + alt bilgi
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { homePathFor, useAuth } from '../context/AuthContext';
import { PUBLIC_NAV } from './navigation';

export default function PublicLayout({ children }) {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="public-layout">
      <header className="site-header">
        <div className="site-container site-header-inner">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-logo">🎓</span>
            <span>KoçPlatform</span>
          </Link>

          <button
            type="button"
            className="menu-toggle"
            aria-label="Menüyü aç/kapat"
            onClick={() => setMenuOpen((v) => !v)}
          >
            ☰
          </button>

          <nav className={`site-nav ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)}>
            {PUBLIC_NAV.map((l) =>
              l.to.includes('#') ? (
                <a key={l.to} href={l.to}>{l.label}</a>
              ) : (
                <NavLink key={l.to} to={l.to} end>{l.label}</NavLink>
              )
            )}
            <div className="site-nav-actions">
              {user ? (
                <Link to={homePathFor(user)} className="btn btn-accent">Panelime Git →</Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-secondary">Giriş Yap</Link>
                  <Link to="/register" className="btn btn-accent">Ücretsiz Kayıt Ol</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main className="public-main">{children ?? <Outlet />}</main>

      <footer className="site-footer">
        <div className="site-container site-footer-inner">
          <div>
            <div className="brand"><span className="brand-logo">🎓</span><span>KoçPlatform</span></div>
            <p>Öğrenci ile koçu buluşturan, deneme analizi ve çalışma planını tek yerde toplayan platform.</p>
          </div>
          <div>
            <h4>Platform</h4>
            <Link to="/listings">Koç İlanları</Link>
            <Link to="/register">Öğrenci Olarak Katıl</Link>
            <Link to="/register?rol=coach">Koç Olarak Katıl</Link>
          </div>
          <div>
            <h4>Hesap</h4>
            <Link to="/login">Giriş Yap</Link>
            <Link to="/register">Kayıt Ol</Link>
          </div>
        </div>
        <div className="site-container site-footer-bottom">
          © {new Date().getFullYear()} KoçPlatform · Yazılım ve Tasarım Mimarisi Projesi
        </div>
      </footer>
    </div>
  );
}
