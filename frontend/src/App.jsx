// Sorumlu: Kenan (ortak dosya — yeni sayfa eklerken gruba haber verin)
import { Routes, Route, NavLink } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Exams from './pages/exams/Exams';
import Listings from './pages/listings/Listings';
import Requests from './pages/requests/Requests';
import Payment from './pages/payment/Payment';
import StudyPlan from './pages/study-plan/StudyPlan';
import Chat from './pages/chat/Chat';
import Admin from './pages/admin/Admin';
import NotificationCenter from './pages/chat/NotificationCenter';

const links = [
  ['/', 'Ana Sayfa'], ['/login', 'Giriş'], ['/exams', 'Denemeler'],
  ['/listings', 'İlanlar'], ['/requests', 'Talepler'], ['/plan', 'Çalışma Planı'], ['/chat', 'Sohbet'], ['/admin', 'Yönetici'],
];

export default function App() {
  return (
    <div className="layout">
      <nav className="nav">
        <b>🎓 KoçPlatform</b>
        {links.map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
        <NotificationCenter placement="sidebar" />
      </nav>
      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />       {/* Kerem */}
          <Route path="/register" element={<Register />} /> {/* Kerem */}
          <Route path="/exams" element={<Exams />} />       {/* Kerem + Kenan (grafik) */}
          <Route path="/listings" element={<Listings />} /> {/* Recep */}
          <Route path="/requests" element={<Requests />} /> {/* Recep */}
          <Route path="/payment/:requestId" element={<Payment />} /> {/* Recep */}
          <Route path="/plan" element={<StudyPlan />} />    {/* Kenan */}
          <Route path="/chat" element={<Chat />} />         {/* Emir Ali */}
          <Route path="/admin" element={<Admin />} />       {/* Emir Ali */}
        </Routes>
      </main>
    </div>
  );
}