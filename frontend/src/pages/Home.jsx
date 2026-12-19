// Sorumlu: Kenan — Rol bazlı ana panel (Bileşen Mimarisi kullanımı)
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { Button, Card, Loading } from '../components';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = { student: 'Öğrenci', coach: 'Koç', admin: 'Yönetici' };

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth(); // ProtectedRoute sayesinde burada user her zaman dolu
  const [exams, setExams] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [students, setStudents] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      const pick = (res, fn) => (res.status === 'fulfilled' ? fn(res.value.data) : []);
      const asList = (d) => (Array.isArray(d) ? d : []);

      if (user.role === 'student') {
        const [examsRes, tasksRes, coachesRes] = await Promise.allSettled([
          api.get('/exams'),
          api.get('/study-plan/tasks'),
          api.get('/requests/my-coaches'),
        ]);
        if (!active) return;
        setExams(pick(examsRes, (d) => asList(d?.denemeler)));
        setTasks(pick(tasksRes, (d) => (Array.isArray(d) ? d : asList(d?.gorevler))));
        setCoaches(pick(coachesRes, asList));
      } else if (user.role === 'coach') {
        const [studentsRes, listingsRes] = await Promise.allSettled([
          api.get('/requests/my-students'),
          api.get('/listings/mine'),
        ]);
        if (!active) return;
        setStudents(pick(studentsRes, asList));
        setListings(pick(listingsRes, asList));
      }
      setLoading(false);
    }

    loadData();
    return () => {
      active = false;
    };
  }, [user.role]);

  if (loading) {
    return <Loading text="Ana panel yükleniyor..." />;
  }

  return (
    <div>
      {/* Üst Karşılama */}
      <Card>
        <div className="flex-between" style={{ flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ marginBottom: 4 }}>Hoş geldin, {user.name}</h1>
            <small className="text-muted">{user.email}</small>
          </div>
          <span className="badge">{ROLE_LABELS[user.role] || user.role}</span>
        </div>
      </Card>

      {/* ÖĞRENCİ PANELİ */}
      {user.role === 'student' && (
        <>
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

          <Card
            title="🎓 Koçlarım"
            subtitle={coaches.length ? `${coaches.length} aktif koçun var` : 'Henüz aktif koçun yok'}
            action={
              coaches.length > 0 && (
                <Button variant="secondary" onClick={() => navigate('/listings')}>
                  Koç Bul
                </Button>
              )
            }
          >
            {coaches.length === 0 ? (
              <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
                <p className="text-muted" style={{ margin: 0 }}>
                  Henüz bir koçla çalışmıyorsun. İlanları inceleyip ilk talebini gönderebilirsin.
                </p>
                <Button variant="primary" onClick={() => navigate('/listings')}>
                  Koç Bul
                </Button>
              </div>
            ) : (
              coaches.map((coach) => (
                <div
                  key={coach.id}
                  className="flex-between"
                  style={{ padding: '12px 0', borderBottom: '1px solid var(--color-border)' }}
                >
                  <div>
                    <b>{coach.name}</b>
                    <div>
                      <small className="text-muted">{coach.email}</small>
                    </div>
                  </div>
                  <Button variant="secondary" onClick={() => navigate('/chat')}>
                    Mesaj Gönder
                  </Button>
                </div>
              ))
            )}
          </Card>
        </>
      )}

      {/* KOÇ PANELİ */}
      {user.role === 'coach' && (
        <div className="grid grid-2">
          <Card
            title="👨🎓 Öğrencilerim"
            subtitle={`${students.length} aktif öğrenci`}
            action={
              <Button variant="primary" onClick={() => navigate('/plan')}>
                Görev Ata
              </Button>
            }
          >
            {students.length === 0 && <p className="text-muted">Henüz aktif öğrencin yok.</p>}
            {students.map((st) => (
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
            title="📢 İlanlarım"
            subtitle={`${listings.length} ilanın var`}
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
    </div>
  );
}
