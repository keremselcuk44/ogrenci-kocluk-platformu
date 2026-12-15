// Sorumlu: Kerem (veri + form) + Kenan (grafik)
// Veri: GET /api/exams, GET /api/exams/:id, GET /api/exams/stats
// Öğrenci: kendi denemeleri, ekleme (ExamFormModal → POST /api/exams) ve silme (DELETE /api/exams/:id)
// Koç: GET /api/exams/students ile aktif öğrencilerinden birini seçer, denemelerini yalnızca görüntüler
//      (backend de aynı kuralı uygular: koç yalnızca aktif öğrencisinin denemelerini görür)
// Sayfaya kimin girebileceğini App.jsx (ProtectedRoute) belirler; burada giriş kontrolü yok.
import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Input, Loading, Modal } from '../../components';
import { NetLineChart, SubjectBarChart } from '../../charts';
import ExamFormModal from './ExamFormModal';
import './exams.css';

const cell = { padding: '8px 10px', borderBottom: '1px solid var(--color-border)', textAlign: 'left' };
const examTitle = (e) => e.exam_name || `${e.exam_type} denemesi`;

export default function Exams() {
  const { hasRole } = useAuth();
  const isStudent = hasRole('student'); // ekleme / silme yalnızca öğrencide
  const isCoach = hasRole('coach');

  // Koç: aktif öğrenci listesi ve seçili öğrenci
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState('');

  const [exams, setExams] = useState([]);
  const [stats, setStats] = useState(null);
  const [type, setType] = useState('');
  const [detail, setDetail] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // artınca istatistikler yeniden çekilir

  // Koç bir öğrenci seçene kadar veri çekilmez
  const ready = !isCoach || Boolean(studentId);

  // Koç: aktif öğrencilerini getir, ilkini seç
  useEffect(() => {
    if (!isCoach) return;
    api
      .get('/exams/students')
      .then(({ data }) => {
        const list = data.ogrenciler || [];
        setStudents(list);
        setStudentId(list[0] ? String(list[0].id) : '');
        if (!list.length) setLoading(false);
      })
      .catch((err) => {
        setError(errorMessage(err, 'Öğrenci listesi alınamadı'));
        setLoading(false);
      });
  }, [isCoach]);

  // Denemeleri getirir; preferredType verilirse o tür seçilir (yeni eklenen denemenin türü).
  // Seçili tür artık yoksa (ör. son denemesi silindiyse) ilk mevcut türe geçilir.
  const loadExams = useCallback(
    (preferredType) => {
      if (!ready) return Promise.resolve();
      return api
        .get('/exams', { params: isCoach ? { studentId } : {} })
        .then(({ data }) => {
          const list = data.denemeler || [];
          const available = new Set(list.map((e) => e.exam_type));
          setExams(list);
          setType((current) => {
            if (preferredType && available.has(preferredType)) return preferredType;
            if (available.has(current)) return current;
            return list[0]?.exam_type || '';
          });
        })
        .catch((err) => setError(errorMessage(err, 'Denemeler alınamadı')));
    },
    [ready, isCoach, studentId]
  );

  useEffect(() => {
    if (!ready) return;
    setLoading(true);
    setDetail(null);
    setError('');
    loadExams().finally(() => setLoading(false));
  }, [ready, loadExams]);

  // Seçili sınav türü değiştikçe /api/exams/stats istatistiklerini çek
  useEffect(() => {
    if (!ready || !type) return setStats(null);
    api
      .get('/exams/stats', { params: { ...(isCoach ? { studentId } : {}), type } })
      .then(({ data }) => setStats(data.istatistik || null))
      .catch(() => setStats(null));
  }, [ready, isCoach, studentId, type, refreshKey]);

  // Başarı mesajı birkaç saniye sonra kaybolsun
  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(''), 4000);
    return () => clearTimeout(t);
  }, [success]);

  const handleSaved = async (deneme) => {
    setFormOpen(false);
    setError('');
    await loadExams(deneme.exam_type);
    setRefreshKey((k) => k + 1);
    setSuccess(`"${examTitle(deneme)}" kaydedildi · Toplam net: ${deneme.total_net}`);
  };

  const openDetail = async (id) => {
    try {
      const { data } = await api.get(`/exams/${id}`);
      setDetail(data.deneme);
    } catch (err) {
      setError(errorMessage(err, 'Deneme detayı alınamadı'));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/exams/${toDelete.id}`);
      setSuccess(`"${examTitle(toDelete)}" silindi`);
      setToDelete(null);
      setDetail(null);
      await loadExams();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err, 'Deneme silinemedi'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const selectedStudent = students.find((s) => String(s.id) === studentId);
  const types = [...new Set(exams.map((e) => e.exam_type))];
  const filtered = exams.filter((e) => e.exam_type === type);
  const fallbackLineData = [...filtered].reverse().map((e) => ({ ad: examTitle(e), net: e.total_net, tarih: e.exam_date }));

  const header = (
    <div className="flex-between" style={{ marginBottom: 16 }}>
      <h2 style={{ margin: 0 }}>{isCoach ? '📊 Öğrenci Denemeleri' : '📊 Denemelerim'}</h2>
      {isStudent && <Button onClick={() => setFormOpen(true)}>+ Deneme Ekle</Button>}
      {isCoach && students.length > 0 && (
        <div className="exam-student-picker">
          <Input label="Öğrenci" id="exam-student" as="select" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Input>
        </div>
      )}
    </div>
  );

  let body;
  if (loading) {
    body = <Loading text="Deneme verileri yükleniyor..." />;
  } else if (isCoach && students.length === 0) {
    body = (
      <Card>
        <div className="exam-empty">
          <div className="exam-empty-icon">👥</div>
          <h3>Henüz aktif öğrencin yok</h3>
          <p className="text-muted">Bir öğrencinin talebini onayladığında denemelerini buradan takip edebilirsin.</p>
        </div>
      </Card>
    );
  } else if (exams.length === 0) {
    body = (
      <Card>
        <div className="exam-empty">
          <div className="exam-empty-icon">📝</div>
          {isStudent ? (
            <>
              <h3>Henüz deneme eklemedin</h3>
              <p className="text-muted">İlk denemeni ekle; netlerin otomatik hesaplansın, gelişimini grafikte gör.</p>
              <Button onClick={() => setFormOpen(true)}>+ Deneme Ekle</Button>
            </>
          ) : (
            <>
              <h3>{selectedStudent?.name || 'Bu öğrenci'} henüz deneme eklemedi</h3>
              <p className="text-muted">Öğrencin deneme ekledikçe sonuçlar burada görünecek.</p>
            </>
          )}
        </div>
      </Card>
    );
  } else {
    body = (
      <>
        {/* Üst İstatistik Özet Kartları (/api/exams/stats verisinden) */}
        {stats && stats.exam_count > 0 && (
          <div className="grid grid-3" style={{ marginBottom: 16 }}>
            <Card title="📈 Ortalama Net">
              <h2 style={{ margin: 0 }}>{stats.average_net}</h2>
              <small className="text-muted">
                {stats.exam_count} {stats.exam_type} denemesi
              </small>
            </Card>

            <Card title="🏆 En İyi / Geliştirilecek Ders">
              <div>
                <span className="badge badge-success">
                  En iyi: {stats.best_subject?.subject || '-'} (%{stats.best_subject?.success_rate ?? '-'})
                </span>
              </div>
              <div style={{ marginTop: 8 }}>
                <span className="badge badge-warning">
                  Odaklan: {stats.worst_subject?.subject || '-'} (%{stats.worst_subject?.success_rate ?? '-'})
                </span>
              </div>
            </Card>

            <Card title="🚀 Net Gelişimi">
              {stats.improvement ? (
                <>
                  <h2 style={{ margin: 0 }}>
                    {stats.improvement.difference >= 0 ? '+' : ''}
                    {stats.improvement.difference} net
                  </h2>
                  <small className="text-muted">
                    {stats.improvement.first_net} → {stats.improvement.last_net}
                    {stats.improvement.percent != null ? ` (%${stats.improvement.percent})` : ''}
                  </small>
                </>
              ) : (
                <small className="text-muted">Gelişim için en az 2 deneme gerekir.</small>
              )}
            </Card>
          </div>
        )}

        {/* Çizgi ve Sütun Grafikleri (Kenan) */}
        <div className="grid grid-2">
          <Card
            title="📊 Deneme Net Gelişimi"
            subtitle={`${filtered.length} ${type} denemesi`}
            action={
              types.length > 1 && (
                <div className="flex">
                  {types.map((t) => (
                    <Button key={t} variant={t === type ? 'primary' : 'secondary'} onClick={() => setType(t)}>
                      {t}
                    </Button>
                  ))}
                </div>
              )
            }
          >
            <NetLineChart data={stats?.grafik?.length ? stats.grafik : fallbackLineData} />
          </Card>

          <Card title="📚 Ders Bazında Ortalama Net" subtitle={`${type} ders kırılımı`}>
            <SubjectBarChart data={stats?.subjects || []} />
          </Card>
        </div>

        {/* Deneme Listesi: tüm türler, satıra tıklayınca ders bazında detay */}
        <Card title="📋 Deneme Listesi" subtitle="Detay için bir satıra tıkla">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={cell}>Tarih</th>
                <th style={cell}>Deneme</th>
                <th style={cell}>Tür</th>
                <th style={cell}>Toplam Net</th>
                {isStudent && <th style={cell} />}
              </tr>
            </thead>
            <tbody>
              {exams.map((e) => (
                <tr
                  key={e.id}
                  className="exam-row"
                  tabIndex={0}
                  onClick={() => openDetail(e.id)}
                  onKeyDown={(ev) => ev.key === 'Enter' && openDetail(e.id)}
                >
                  <td style={cell}>{e.exam_date}</td>
                  <td style={cell}>{examTitle(e)}</td>
                  <td style={cell}>
                    <span className="badge">{e.exam_type}</span>
                  </td>
                  <td style={cell}>
                    <b>{e.total_net}</b>
                  </td>
                  {isStudent && (
                    <td style={{ ...cell, textAlign: 'right' }}>
                      <Button
                        variant="danger"
                        style={{ padding: '4px 10px' }}
                        onClick={(ev) => {
                          ev.stopPropagation(); // satırın detay açmasını engelle
                          setToDelete(e);
                        }}
                      >
                        Sil
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </>
    );
  }

  return (
    <div>
      {header}
      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {body}

      {/* Ders bazında detay */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `🔎 ${examTitle(detail)}` : ''}
        footer={
          isStudent &&
          detail && (
            <Button
              variant="danger"
              onClick={() => {
                setToDelete(detail);
                setDetail(null); // iki pencere üst üste açılmasın
              }}
            >
              Denemeyi Sil
            </Button>
          )
        }
      >
        {detail && (
          <>
            <p className="text-muted" style={{ marginTop: 0 }}>
              {detail.exam_type} · {detail.exam_date} · Toplam net: <b>{detail.total_net}</b>
            </p>
            <table className="exam-form-table">
              <thead>
                <tr>
                  {['Ders', 'Doğru', 'Yanlış', 'Boş', 'Net'].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detail.results.map((r) => (
                  <tr key={r.id}>
                    <td>{r.subject}</td>
                    <td>{r.correct}</td>
                    <td>{r.wrong}</td>
                    <td>{r.empty}</td>
                    <td className="exam-form-net">{r.net}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Modal>

      {/* Silme onayı — Kenan'ın ConfirmDialog bileşeni gelince onunla değiştirilecek */}
      <Modal
        open={Boolean(toDelete)}
        onClose={deleting ? undefined : () => setToDelete(null)}
        title="Denemeyi sil"
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)} disabled={deleting}>
              Vazgeç
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleting}>
              Sil
            </Button>
          </>
        }
      >
        {toDelete && (
          <p style={{ margin: 0 }}>
            <b>{examTitle(toDelete)}</b> ({toDelete.exam_date}) silinsin mi? Ders sonuçları da silinir, bu işlem geri alınamaz.
          </p>
        )}
      </Modal>

      {isStudent && <ExamFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={handleSaved} />}
    </div>
  );
}
