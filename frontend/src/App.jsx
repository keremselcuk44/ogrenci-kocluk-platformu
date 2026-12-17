// Sorumlu: Kenan (ortak dosya — yeni sayfa eklerken gruba haber verin)
// Yönlendirme yapısı:
//   PublicLayout  → herkese açık tanıtım sayfası
//   GuestRoute    → yalnızca giriş YAPMAMIŞ kullanıcılar (login, register)
//   AdaptiveLayout→ herkese açık ama giriş yapan kullanıcı panel düzeninde görür (ilanlar)
//   ProtectedRoute→ giriş zorunlu; roles verilirse yalnızca o roller
// Yeni sayfa: buraya route + layouts/navigation.js içine menü satırı ekleyin.
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useDocumentTitle, getTitleForPath } from './hooks/useDocumentTitle';
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import AppLayout, { AdaptiveLayout } from './layouts/AppLayout';

import Landing from './pages/Landing';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/profile/Profile';
import Exams from './pages/exams/Exams';
import Listings from './pages/listings/Listings';
import Requests from './pages/requests/Requests';
import Payment from './pages/payment/Payment';
import StudyPlan from './pages/study-plan/StudyPlan';
import Chat from './pages/chat/Chat';
import Admin from './pages/admin/Admin';
import NotFound from './pages/errors/NotFound';
import { ToastProvider } from './components';

function RouteTitleSync() {
  const { pathname } = useLocation();
  useDocumentTitle(getTitleForPath(pathname));
  return null;
}

export default function App() {
  return (
    <ToastProvider>
    <RouteTitleSync />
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
    </ToastProvider>
  );
}
