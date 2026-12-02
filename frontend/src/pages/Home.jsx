import { useEffect, useState } from 'react';
import api from '../api/client';

export default function Home() {
  const [health, setHealth] = useState(null);
  useEffect(() => { api.get('/health').then((r) => setHealth(r.data)).catch(() => setHealth({ durum: 'ulaşılamıyor' })); }, []);

  return (
    <div className="card">
      <h1>🎓 Öğrenci Koçluk ve Gelişim Platformu</h1>
      <p>Kurulum başarılı! Bu sayfayı görüyorsanız frontend çalışıyor.</p>
      <p><b>Backend:</b> {health?.durum ?? 'kontrol ediliyor...'} · <b>Veritabanı:</b> {health?.veritabani ?? '-'}</p>
    </div>
  );
}
