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
        const [examsRes, tasksRes] = await Promise.allSettled([
          api.get('/exams'),
          api.get('/study-plan/tasks'),
        ]);
        if (!active) return;
        setExams(pick(examsRes, (d) => asList(d?.denemeler)));
        setTasks(pick(tasksRes, (d) => (Array.isArray(d) ? d : asList(d?.gorevler))));
      } else if (user.role === 'coach') {
        // TODO (Kenan + Recep): /study-plan/students şu an TÜM öğrencileri döndürüyor;
        // yalnızca bu koçla onaylı/ödenmiş talebi olan öğrenciler gelmeli.
        const [studentsRes, listingsRes] = await Promise.allSettled([
          api.get('/study-plan/students'),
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
            {students.length === 0 && <p className="text-muted">Henüz öğrencin yok.</p>}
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