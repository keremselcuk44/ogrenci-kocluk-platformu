// Sorumlu: Kenan — Herkese açık tanıtım (ana) sayfası
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { homePathFor, useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const FEATURES = [
  { icon: '📊', title: 'Deneme Analizi', text: 'TYT, AYT ve LGS denemelerini gir; netlerin otomatik hesaplansın, gelişimini grafiklerle izle.' },
  { icon: '📅', title: 'Haftalık Çalışma Planı', text: 'Koçun sana görev atar, sen tamamladıkça işaretlersin. Hangi gün ne çalışacağın hep belli.' },
  { icon: '🔎', title: 'Koç Bul', text: 'Branşa ve bütçeye göre koç ilanlarını incele, tek tıkla koçluk talebi gönder.' },
  { icon: '💬', title: 'Anlık Mesajlaşma', text: 'Koçunla platform içinden anlık yazış; talep ve deneme bildirimleri anında gelsin.' },
];

const STEPS = [
  { no: 1, title: 'Ücretsiz kayıt ol', text: 'Öğrenci ya da koç olarak bir dakikada hesabını oluştur.' },
  { no: 2, title: 'Koçunu seç', text: 'İlanları incele, sana uygun koça talep gönder.' },
  { no: 3, title: 'Onay ve ödeme', text: 'Koç talebini onaylar, güvenli (demo) ödeme ile süreci başlat.' },
  { no: 4, title: 'Birlikte gelişin', text: 'Plan, deneme analizi ve mesajlaşma ile hedefine ilerle.' },
];

export default function Landing() {
  useDocumentTitle('Ana Sayfa');
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [totalListings, setTotalListings] = useState(null);

  useEffect(() => {
    api
      .get('/listings')
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setTotalListings(list.length);
        setListings(list.slice(0, 3));
      })
      .catch(() => {
        setTotalListings(0);
        setListings([]);
      });
  }, []);

  return (
    <>
      <section className="hero">
        <div className="site-container hero-inner">
          <div>
            <span className="hero-eyebrow">YKS ve LGS hazırlığında yanındayız</span>
            <h1>Hedefine giden yolda <span>doğru koç</span>, doğru plan.</h1>
            <p>
              Öğrenciyi koçuyla buluşturan, deneme netlerini analiz eden ve haftalık çalışma planını
              tek ekranda toplayan koçluk platformu.
            </p>
            <div className="hero-actions">
              {user ? (
                <Link to={homePathFor(user)} className="btn btn-accent btn-lg">Panelime Git →</Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-accent btn-lg">Hemen Başla</Link>
                  <Link to="/listings" className="btn btn-ghost btn-lg">Koçları İncele</Link>
                </>
              )}
            </div>
          </div>
          <div className="hero-card">
            <div className="hero-stat">
              <b>{totalListings !== null && totalListings > 0 ? `${totalListings} ilan` : 'Canlı ilanlar'}</b>
              <span>aktif koçluk ilanı</span>
            </div>
            <div className="hero-stat">
              <b>3 sınav</b>
              <span>TYT · AYT · LGS desteği</span>
            </div>
            <div className="hero-stat">
              <b>7/24</b>
              <span>koçunla anlık mesaj</span>
            </div>
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-container">
          <h2 className="section-title">Neler sunuyoruz?</h2>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section alt" id="nasil-calisir">
        <div className="site-container">
          <h2 className="section-title">Nasıl çalışır?</h2>
          <div className="steps">
            {STEPS.map((s) => (
              <div key={s.no} className="step">
                <span className="step-no">{s.no}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {listings.length > 0 && (
        <section className="site-section">
          <div className="site-container">
            <div className="flex-between" style={{ marginBottom: 20 }}>
              <h2 className="section-title" style={{ margin: 0 }}>Öne çıkan koçluk ilanları</h2>
              <Link to="/listings">Tümünü gör →</Link>
            </div>
            <div className="feature-grid three">
              {listings.map((l) => (
                <div key={l.id} className="feature-card listing-card">
                  <div className="flex-between">
                    <span className="badge">{l.subject || 'Genel'}</span>
                    <b className="price">{Number(l.price).toLocaleString('tr-TR')} ₺</b>
                  </div>
                  <h3>{l.title}</h3>
                  <p>{l.description}</p>
                  {l.coach_name && <small className="text-muted">Koç: {l.coach_name}</small>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {!user && (
        <section className="cta">
          <div className="site-container cta-inner">
            <div>
              <h2>Koç musun?</h2>
              <p>İlanını yayınla, öğrencilerine plan ata ve gelişimlerini tek panelden takip et.</p>
            </div>
            <Link to="/register?rol=coach" className="btn btn-accent btn-lg">Koç Olarak Katıl</Link>
          </div>
        </section>
      )}
    </>
  );
}
