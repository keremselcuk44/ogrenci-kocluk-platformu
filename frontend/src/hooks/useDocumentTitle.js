// Sorumlu: Kenan — Tarayıcı sekme başlığı yönetimi
import { useEffect } from 'react';

const DEFAULT_TITLE = 'KoçPlatform — Öğrenci Koçluk Platformu';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · KoçPlatform` : DEFAULT_TITLE;
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title]);
}

const ROUTE_TITLES = [
  { match: (p) => p === '/', title: 'Ana Sayfa' },
  { match: (p) => p === '/login', title: 'Giriş Yap' },
  { match: (p) => p === '/register', title: 'Kayıt Ol' },
  { match: (p) => p === '/listings', title: 'Koç İlanları' },
  { match: (p) => p.startsWith('/listings/'), title: 'İlan Detayı' },
  { match: (p) => p === '/panel', title: 'Panelim' },
  { match: (p) => p === '/exams', title: 'Denemelerim' },
  { match: (p) => p === '/plan', title: 'Çalışma Planı' },
  { match: (p) => p === '/requests', title: 'Talepler' },
  { match: (p) => p.startsWith('/payment/'), title: 'Ödeme' },
  { match: (p) => p === '/chat', title: 'Sohbet' },
  { match: (p) => p === '/profile', title: 'Profilim' },
  { match: (p) => p === '/admin', title: 'Yönetici Paneli' },
];

export function getTitleForPath(pathname) {
  const found = ROUTE_TITLES.find((r) => r.match(pathname));
  return found ? found.title : 'Sayfa Bulunamadı';
}
