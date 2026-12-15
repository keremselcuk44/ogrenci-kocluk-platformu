// Sorumlu: Kenan (menü bakımı) — Role göre yan menü bağlantıları
// Yeni sayfa eklerken: App.jsx'e route + buraya ilgili rol(ler) için bir satır.
export const NAV_BY_ROLE = {
  student: [
    { to: '/panel', label: 'Panelim', icon: '🏠' },
    { to: '/exams', label: 'Denemelerim', icon: '📊' },
    { to: '/plan', label: 'Çalışma Planım', icon: '📅' },
    { to: '/listings', label: 'Koç Bul', icon: '🔎' },
    { to: '/requests', label: 'Taleplerim', icon: '📨' },
    { to: '/chat', label: 'Mesajlar', icon: '💬' },
  ],
  coach: [
    { to: '/panel', label: 'Panelim', icon: '🏠' },
    { to: '/listings', label: 'İlanlarım', icon: '📢' },
    { to: '/requests', label: 'Gelen Talepler', icon: '📨' },
    { to: '/plan', label: 'Öğrenci Planları', icon: '📅' },
    { to: '/exams', label: 'Öğrenci Denemeleri', icon: '📊' },
    { to: '/chat', label: 'Mesajlar', icon: '💬' },
  ],
  admin: [
    { to: '/admin', label: 'Yönetim Paneli', icon: '🛡️' },
    { to: '/listings', label: 'İlanlar', icon: '📢' },
    { to: '/chat', label: 'Mesajlar', icon: '💬' },
  ],
};

export const PUBLIC_NAV = [
  { to: '/', label: 'Ana Sayfa' },
  { to: '/listings', label: 'Koç İlanları' },
  { to: '/#nasil-calisir', label: 'Nasıl Çalışır?' },
];
