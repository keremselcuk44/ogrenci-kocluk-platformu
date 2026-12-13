// Sorumlu: Kenan — Rol bazlı ana panel (Bileşen Mimarisi kullanımı)
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { Button, Card, Loading } from '../components';

const ROLE_LABELS = { student: 'Öğrenci', coach: 'Koç', admin: 'Yönetici' };

// Hafta 4 study-plan API'si hazır olana kadar boş kalmaması için örnek görevler
const FALLBACK_TASKS = [
  { id: 1, title: 'Türev 40 soru', subject: 'Matematik', due_date: '2026-12-10', is_done: false },
  { id: 2, title: 'Paragraf 50 soru', subject: 'Türkçe', due_date: '2026-12-11', is_done: false },
];

const FALLBACK_STUDENTS = [
  { id: 3, name: 'Mehmet Öğrenci', email: 'mehmet@koc.com' },
];

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [health, setHealth] = useState(null);
  const [exams, setExams] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      const token = localStorage.getItem('token');

      const [healthRes, meRes, listingsRes] = await Promise.allSettled([
        api.get('/health'),
        token ? api.get('/auth/me') : Promise.resolve(null),
        api.get('/listings'),
      ]);

      if (!active) return;

      setHealth(
        healthRes.status === 'fulfilled'
          ? healthRes.value.data
          : { durum: 'ulaşılamıyor', veritabani: '-' }
      );

      setListings(
        listingsRes.status === 'fulfilled' && Array.isArray(listingsRes.value.data)
          ? listingsRes.value.data
          : []
      );

      const currentUser =
        meRes.status === 'fulfilled' && meRes.value?.data?.kullanici
          ? meRes.value.data.kullanici
          : null;

      if (token && !currentUser) {
        localStorage.removeItem('token');
      }
      setUser(currentUser);

      // Öğrenci ise kendi denemelerini ve görevlerini çek
      if (currentUser?.role === 'student') {
        const [examsRes, tasksRes] = await Promise.allSettled([
          api.get('/exams'),
          api.get('/study-plan/tasks'),
        ]);
        if (!active) return;

        const examList =
          examsRes.status === 'fulfilled' && Array.isArray(examsRes.value.data?.denemeler)
            ? examsRes.value.data.denemeler
            : [];
        setExams(examList);

        const rawTasks = tasksRes.status === 'fulfilled' ? tasksRes.value.data : null;
        const taskList = Array.isArray(rawTasks)
          ? rawTasks
          : Array.isArray(rawTasks?.gorevler)
            ? rawTasks.gorevler
            : FALLBACK_TASKS;
        setTasks(taskList);
      }

      setLoading(false);
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Loading text="Ana panel yükleniyor..." />;
  }

  // Giriş yapmamış ziyaretçi ekranı
  if (!user) {
    return (
      <div>
        <Card
          title="🎓 Öğrenci Koçluk ve Gelişim Platformu"
          subtitle={`Backend: ${health?.durum ?? '-'} · Veritabanı: ${health?.veritabani ?? '-'}`}
        >
          <p>
            Deneme netlerini takip et, koçunla haftalık çalışma planı oluştur ve gelişimini grafiklerle izle.
          </p>
          <div className="flex" style={{ marginTop: 14 }}>
            <Button variant="primary" onClick={() => navigate('/login')}>
              Giriş Yap
            </Button>
            <Button variant="secondary" onClick={() => navigate('/register')}>
              Kayıt Ol
            </Button>
            <Button variant="accent" onClick={() => navigate('/listings')}>
              Koç İlanlarını İncele
            </Button>
          </div>
        </Card>

        {listings.length > 0 && (
          <Card title="📢 Öne Çıkan Koçluk İlanları">
            <div className="grid grid-2">
              {listings.slice(0, 4).map((l) => (
                <div
                  key={l.id}
                  style={{
                    padding: 14,
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <div className="flex-between">
                    <b>{l.title}</b>
                    <span className="badge badge-success">{l.price} ₺</span>
                  </div>
                  <p className="text-muted" style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>
                    {l.description}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Üst Karşılama */}
      <Card>
        <div className="flex-between" style={{ flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ marginBottom: 4 }}>Hoş geldin, {user.name}</h1>
            <small className="text-muted">
              {user.email} · Backend: <b>{health?.durum ?? '-'}</b> · Veritabanı:{' '}
              <b>{health?.veritabani ?? '-'}</b>
            </small>
          </div>
          <span className="badge">{ROLE_LABELS[user.role] || user.role}</span>
        </div>
      </Card>

      {/* ÖĞRENCİ PANELİ */}
      {user.role === 'student' && (
        <div className="grid grid-2">
          <Card
            title="📊 Son Deneme Netlerin"
            subtitle={exams.length ? `Son ${Math.min(exams.length, 4)} deneme` : 'Kayıtlı deneme yok'}
            action={
              <Button variant="secondary" onClick={() => navigate('/exams')}>
                Tüm Denemeler
              </Button>
            }
          >
            {exams.length === 0 ? (
              <p className="text-muted">Henüz deneme kaydın bulunmuyor.</p>
            ) : (
              exams.slice(0, 4).map((exam) => (
                <div
                  key={exam.id}
                  className="flex-between"
                  style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}
                >
                  <div>
                    <b>{exam.exam_name || `${exam.exam_type} Denemesi`}</b>
                    <div>
                      <small className="text-muted">
                        {exam.exam_type} · {String(exam.exam_date || '').slice(0, 10)}
                      </small>
                    </div>
                  </div>
                  <span className="badge">{exam.total_net} net</span>
                </div>
              ))
            )}
          </Card>

          <Card
            title="📅 Bugünkü ve Yaklaşan Görevlerin"
            subtitle="Haftalık çalışma planın"
            action={
              <Button variant="primary" onClick={() => navigate('/plan')}>
                Çalışma Planı
              </Button>
            }
          >
            {tasks.length === 0 ? (
              <p className="text-muted">Atanmış görev bulunmuyor.</p>
            ) : (
              tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="flex-between"
                  style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}
                >
                  <div>
                    <b style={{ textDecoration: task.is_done ? 'line-through' : 'none' }}>
                      {task.title}
                    </b>
                    <div>
                      <small className="text-muted">
                        {task.subject || 'Genel'} · {String(task.due_date || '-').slice(0, 10)}
                      </small>
                    </div>
                  </div>
                  <span className={`badge ${task.is_done ? 'badge-success' : 'badge-warning'}`}>
                    {task.is_done ? 'Tamamlandı' : 'Bekliyor'}
                  </span>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {/* KOÇ PANELİ */}
      {user.role === 'coach' && (
        <div className="grid grid-2">
          <Card
            title="👨‍🎓 Öğrencilerim"
            subtitle="Takip ettiğin öğrenciler"
            action={
              <Button variant="primary" onClick={() => navigate('/plan')}>
                Görev Ata
              </Button>
            }
          >
            {FALLBACK_STUDENTS.map((st) => (
              <div
                key={st.id}
                className="flex-between"
                style={{ padding: '12px 0', borderBottom: '1px solid var(--color-border)' }}
              >
                <div>
                  <b>{st.name}</b>
                  <div>
                    <small className="text-muted">{st.email}</small>
                  </div>
                </div>
                <div className="flex">
                  <Button variant="secondary" onClick={() => navigate('/chat')}>
                    Mesaj
                  </Button>
                  <Button variant="accent" onClick={() => navigate('/plan')}>
                    Plan
                  </Button>
                </div>
              </div>
            ))}
          </Card>

          <Card
            title="📢 Aktif Koçluk İlanları"
            subtitle={`${listings.length} ilan yayında`}
            action={
              <Button variant="secondary" onClick={() => navigate('/listings')}>
                İlanlara Git
              </Button>
            }
          >
            {listings.length === 0 ? (
              <p className="text-muted">Yayında ilan bulunamadı.</p>
            ) : (
              listings.slice(0, 4).map((l) => (
                <div
                  key={l.id}
                  className="flex-between"
                  style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}
                >
                  <div>
                    <b>{l.title}</b>
                    <div>
                      <small className="text-muted">{l.description}</small>
                    </div>
                  </div>
                  <span className="badge badge-success">{l.price} ₺</span>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {/* YÖNETİCİ PANELİ */}
      {user.role === 'admin' && (
        <div className="grid grid-3">
          <Card title="📢 Aktif İlanlar">
            <h2>{listings.length}</h2>
            <small className="text-muted">Yayındaki koçluk ilanları</small>
          </Card>
          <Card title="🟢 Sistem Durumu">
            <h2>{health?.veritabani === 'bağlı' ? 'Çevrimiçi' : 'Kontrol Et'}</h2>
            <small className="text-muted">Backend & PostgreSQL</small>
          </Card>
          <Card title="⚙️ Yönetim Paneli">
            <p className="text-muted">Kullanıcıları ve sistemi yönet.</p>
            <Button variant="primary" onClick={() => navigate('/admin')}>
              Yöneticiye Git
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}