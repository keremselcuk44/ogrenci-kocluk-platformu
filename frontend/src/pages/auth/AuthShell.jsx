// Sorumlu: Kerem (mantık) + Kenan (görünüm) — Giriş/Kayıt ekranlarının ortak iki sütunlu çerçevesi
import { Link } from 'react-router-dom';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-side">
        <Link to="/" className="brand"><span className="brand-logo">🎓</span><span>KoçPlatform</span></Link>
        <div>
          <h2>Koçunla birlikte planla, denemelerini analiz et, hedefine ulaş.</h2>
          <ul>
            <li>✔ Otomatik net hesaplama ve gelişim grafikleri</li>
            <li>✔ Koçunun atadığı haftalık çalışma planı</li>
            <li>✔ Anlık mesajlaşma ve bildirimler</li>
          </ul>
        </div>
        <small>© {new Date().getFullYear()} KoçPlatform</small>
      </aside>

      <main className="auth-main">
        <div className="auth-box">
          <Link to="/" className="auth-back">← Ana sayfa</Link>
          <h1>{title}</h1>
          {subtitle && <p className="text-muted">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
