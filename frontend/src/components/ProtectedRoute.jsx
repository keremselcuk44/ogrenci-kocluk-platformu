// Sorumlu: Kerem — Sayfa koruması (route guard)
// Kullanım (App.jsx):
//   <Route element={<ProtectedRoute />}> ...giriş gereken sayfalar... </Route>
//   <Route element={<ProtectedRoute roles={['admin']} />}> ...sadece yönetici... </Route>
//   <Route element={<GuestRoute />}> ...login / register... </Route>
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { homePathFor, useAuth } from '../context/AuthContext';
import Loading from './Loading';
import Forbidden from '../pages/errors/Forbidden';

export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading text="Oturum kontrol ediliyor..." />;

  // Giriş yapılmamış → giriş sayfasına; giriş sonrası buraya geri dönülür
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  // Giriş var ama rol uygun değil → 403
  if (roles && !roles.includes(user.role)) return <Forbidden />;

  return <Outlet />;
}

// Giriş yapmış kullanıcı login/register sayfasını görmesin
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading text="Oturum kontrol ediliyor..." />;
  if (user) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}
