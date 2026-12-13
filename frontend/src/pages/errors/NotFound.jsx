// Sorumlu: Kenan — 404: bulunamayan adresler
import { Link } from 'react-router-dom';
import { homePathFor, useAuth } from '../../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  return (
    <div className="error-page">
      <div className="error-code">404</div>
      <h1>Aradığınız sayfa bulunamadı</h1>
      <p className="text-muted">Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.</p>
      <Link to={user ? homePathFor(user) : '/'} className="btn btn-primary">
        {user ? 'Panelime Dön' : 'Ana Sayfaya Dön'}
      </Link>
    </div>
  );
}
