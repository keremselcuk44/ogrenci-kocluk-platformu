// Sorumlu: Kenan (ortak dosya — yeni sayfa eklerken gruba haber verin)
// Yönlendirme yapısı:
//   PublicLayout  → herkese açık tanıtım sayfası
//   GuestRoute    → yalnızca giriş YAPMAMIŞ kullanıcılar (login, register)
//   AdaptiveLayout→ herkese açık ama giriş yapan kullanıcı panel düzeninde görür (ilanlar)
//   ProtectedRoute→ giriş zorunlu; roles verilirse yalnızca o roller
// Yeni sayfa: buraya lazy route + layouts/navigation.js içine menü satırı ekleyin.
import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute';
import { Loading, ToastProvider } from './components';
import PublicLayout from './layouts/PublicLayout';
import AppLayout, { AdaptiveLayout } from './layouts/AppLayout';
import { useDocumentTitle, getTitleForPath } from './hooks/useDocumentTitle';

const Landing = lazy(() => import('./pages/Landing'));
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const Profile = lazy(() => import('./pages/profile/Profile'));
const Exams = lazy(() => import('./pages/exams/Exams'));
const Listings = lazy(() => import('./pages/listings/Listings'));
const ListingDetail = lazy(() => import('./pages/listings/ListingDetail'));
const Requests = lazy(() => import('./pages/requests/Requests'));
const Payment = lazy(() => import('./pages/payment/Payment'));
const StudyPlan = lazy(() => import('./pages/study-plan/StudyPlan'));
const Chat = lazy(() => import('./pages/chat/Chat'));
const Admin = lazy(() => import('./pages/admin/Admin'));
const NotFound = lazy(() => import('./pages/errors/NotFound'));

function RouteTitleSync() {
  const { pathname } = useLocation();
  useDocumentTitle(getTitleForPath(pathname));
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <RouteTitleSync />
      <Suspense fallback={<Loading text="Sayfa yükleniyor..." />}>
        <Routes>
          {/* Herkese açık site */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Landing />} />
          </Route>

          {/* Sadece giriş yapmamış ziyaretçiler */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />       {/* Kerem */}
            <Route path="/register" element={<Register />} /> {/* Kerem */}
          </Route>

          {/* Herkese açık, giriş yapana panel düzeninde */}
          <Route element={<AdaptiveLayout />}>
            <Route path="/listings" element={<Listings />} /> {/* Recep */}
            <Route path="/listings/:id" element={<ListingDetail />} /> {/* Recep */}
          </Route>

{/* Giriş zorunlu sayfalar */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/profile" element={<Profile />} /> {/* Kerem */}
              <Route path="/chat" element={<Chat />} />       {/* Emir Ali */}

              <Route element={<ProtectedRoute roles={['student', 'coach']} />}>
                <Route path="/panel" element={<Home />} />          {/* Kenan */}
                <Route path="/requests" element={<Requests />} />   {/* Recep */}
                <Route path="/plan" element={<StudyPlan />} />      {/* Kenan */}
                <Route path="/exams" element={<Exams />} />         {/* Kerem + Kenan (grafik) · koç yalnızca görüntüler */}
              </Route>

              <Route element={<ProtectedRoute roles={['student']} />}>
                <Route path="/payment/:requestId" element={<Payment />} /> {/* Recep */}
              </Route>

              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="/admin" element={<Admin />} />  {/* Emir Ali */}
              </Route>

              <Route path="/dashboard" element={<Navigate to="/panel" replace />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route element={<PublicLayout />}>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ToastProvider>
  );
}
