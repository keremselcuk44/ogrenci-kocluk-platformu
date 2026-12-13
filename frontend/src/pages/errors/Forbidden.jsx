// Sorumlu: Kerem — 403: giriş var ama bu sayfa için rol yetkisi yok
import { Link } from 'react-router-dom';
import { homePathFor, useAuth } from '../../context/AuthContext';

export default function Forbidden() {
  const { user } = useAuth();
  return (
    <div className="error-page">
      <div className="error-code">403</div>
      <h1>Bu sayfaya erişim yetkiniz yok</h1>
      <p className="text-muted">Hesap türünüz bu sayfayı görüntülemeye izin vermiyor.</p>
      <Link to={homePathFor(user)} className="btn btn-primary">Panelime Dön</Link>
    </div>
  );
}
