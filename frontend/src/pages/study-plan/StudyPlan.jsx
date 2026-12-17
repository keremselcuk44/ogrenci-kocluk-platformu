// Sorumlu: Kenan — Çalışma Planı haftalık ekranı (Pzt-Paz + görev ekleme + tik ile tamamlama)
import { useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Loading,
  Modal,
  PageHeader,
  useToast,
} from '../../components';
import { TaskPieChart } from '../../charts';

const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const SUBJECTS = [
  'Matematik',
  'Türkçe',
  'Geometri',
  'Fizik',
  'Kimya',
  'Biyoloji',
  'Tarih',
  'Coğrafya',
  'Felsefe',
  'Genel',
];

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonday(baseDate) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const day = d.getDay(); // 0=Paz, 1=Pzt, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function formatShortTR(date) {
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export default function StudyPlan() {
  const { user } = useAuth();
  const toast = useToast();
  const isCoachOrAdmin = user?.role === 'coach' || user?.role === 'admin';

  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [tasks, setTasks] = useState([]);
  const [weekOffset, setWeekOffset] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Yeni görev modal durumu
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    subject: 'Matematik',
    due_date: toYMD(new Date()),
    student_id: '',
  });

  // Silme onay penceresi durumu
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Seçili haftanın 7 günü (Pzt -> Paz)
  const weekDays = useMemo(() => {
    const monday = getMonday(new Date());
    monday.setDate(monday.getDate() + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        label: DAY_NAMES[i],
        ymd: toYMD(d),
        shortDate: formatShortTR(d),
      };
    });
  }, [weekOffset]);

  const todayYMD = toYMD(new Date());

  // Koç/Admin ise öğrenci listesini çek
  useEffect(() => {
    if (!isCoachOrAdmin) return;
    let active = true;

    api
      .get('/study-plan/students')
      .then(({ data }) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setStudents(list);
        if (list.length > 0) {
          setForm((prev) => (prev.student_id ? prev : { ...prev, student_id: String(list[0].id) }));
        }
      })
      .catch((err) => {
        if (active) setError(errorMessage(err));
      });

    return () => {
      active = false;
    };
  }, [isCoachOrAdmin]);

  // Görevleri çek (koç öğrenci filtresi seçtiyse ?studentId= ekler)
  useEffect(() => {
    if (!user) return;
    let active = true;

    async function fetchTasks() {
      setLoading(true);
      setError('');
      try {
        const query = selectedStudentId ? `?studentId=${selectedStudentId}` : '';
        const { data } = await api.get(`/study-plan/tasks${query}`);
        if (active) setTasks(Array.isArray(data) ? data : []);
      } catch (err) {
        if (active) setError(errorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTasks();
    return () => {
      active = false;
    };
  }, [user, selectedStudentId]);

  const weekSet = useMemo(() => new Set(weekDays.map((d) => d.ymd)), [weekDays]);
  const otherTasks = useMemo(
    () => tasks.filter((t) => !t.due_date || !weekSet.has(String(t.due_date).slice(0, 10))),
    [tasks, weekSet]
  );

  const doneCount = tasks.filter((t) => t.is_done).length;
  const completionRate = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  // Tik ile tamamlama / geri alma
  async function toggleTask(task) {
    setError('');
    try {
      const nextDone = !task.is_done;
      const { data } = await api.patch(`/study-plan/tasks/${task.id}`, {
        is_done: nextDone,
      });
      setTasks((prev) => prev.map((item) => (item.id === task.id ? { ...item, ...data } : item)));
      toast.success(nextDone ? 'Görev tamamlandı!' : 'Görev bekliyor olarak işaretlendi.');
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      toast.error(msg);
    }
  }

  // Onaylı görev silme
  async function confirmDeleteTask() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/study-plan/tasks/${deleteTarget.id}`);
      setTasks((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success('Görev silindi.');
      setDeleteTarget(null);
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }

  // Yeni görev ekleme
  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title.trim()) return;

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        subject: form.subject,
        due_date: form.due_date || null,
      };
      if (isCoachOrAdmin) {
        payload.student_id = Number(form.student_id);
      }

      const { data } = await api.post('/study-plan/tasks', payload);

      const matchedStudent = students.find((s) => s.id === data.student_id);
      const enriched = matchedStudent ? { ...data, student_name: matchedStudent.name } : data;

      setTasks((prev) => [enriched, ...prev]);
      setForm((prev) => ({ ...prev, title: '' }));
      setModalOpen(false);
      toast.success('Yeni görev eklendi.');
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Loading text="Çalışma planı yükleniyor..." />;
  }

  return (
    <div>
      <PageHeader
        title="Haftalık Çalışma Planı"
        subtitle={`${weekDays[0].shortDate} – ${weekDays[6].shortDate} · Tamamlanan: ${doneCount}/${tasks.length} (%${completionRate})`}
        action={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            + Yeni Görev
          </Button>
        }
      />

      {error && <div className="alert alert-error">{error}</div>}

      {/* Hafta Gezinme ve Öğrenci Filtresi */}
      <Card>
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="flex" style={{ flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => setWeekOffset((w) => w - 1)}>
              ◀ Önceki Hafta
            </Button>
            <Button variant="secondary" onClick={() => setWeekOffset(0)}>
              Bu Hafta
            </Button>
            <Button variant="secondary" onClick={() => setWeekOffset((w) => w + 1)}>
              Sonraki Hafta ▶
            </Button>
          </div>

          {isCoachOrAdmin && students.length > 0 && (
            <div className="flex">
              <label htmlFor="plan-student-filter" className="text-muted" style={{ fontSize: '0.85rem' }}>
                Öğrenci:
              </label>
              <select
                id="plan-student-filter"
                className="form-input"
                style={{ width: 'auto', padding: '7px 10px' }}
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                <option value="">Tümü</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </Card>

      {tasks.length === 0 ? (
        <EmptyState
          icon="📅"
          title="Henüz çalışma görevi yok"
          description={
            isCoachOrAdmin
              ? 'Seçili öğrenci için haftalık çalışma görevleri ekleyerek planı başlatabilirsin.'
              : 'Kendi hedeflerini ekleyerek haftalık çalışma planını hemen oluşturabilirsin.'
          }
          action={
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              + İlk Görevi Ekle
            </Button>
          }
        />
      ) : (
        <>
          {/* Pzt - Paz 7 Sütunlu Haftalık Pano */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
              gap: 12,
              marginBottom: 18,
            }}
          >
            {weekDays.map((day) => {
              const dayTasks = tasks.filter(
                (t) => String(t.due_date || '').slice(0, 10) === day.ymd
              );
              const isToday = day.ymd === todayYMD;

              return (
                <div
                  key={day.ymd}
                  className="card"
                  style={{
                    padding: 14,
                    marginBottom: 0,
                    borderColor: isToday ? 'var(--color-accent)' : 'var(--color-border)',
                    borderWidth: isToday ? 2 : 1,
                    minHeight: 190,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    className="flex-between"
                    style={{ paddingBottom: 8, borderBottom: '1px solid var(--color-border)' }}
                  >
                    <div>
                      <b>{day.label}</b>{' '}
                      <small className="text-muted">{day.shortDate}</small>
                    </div>
                    {isToday && <span className="badge">Bugün</span>}
                  </div>

                  {dayTasks.length === 0 ? (
                    <small className="text-muted" style={{ marginTop: 6 }}>
                      Görev yok
                    </small>
                  ) : (
                    dayTasks.map((task) => (
                      <div
                        key={task.id}
                        style={{
                          padding: 10,
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--color-border)',
                          background: task.is_done ? 'var(--color-success-bg)' : '#f8fafc',
                        }}
                      >
                        <div className="flex-between" style={{ alignItems: 'flex-start', gap: 6 }}>
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 8,
                              cursor: 'pointer',
                              flex: 1,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(task.is_done)}
                              onChange={() => toggleTask(task)}
                              style={{ marginTop: 3, cursor: 'pointer' }}
                            />
                            <span
                              style={{
                                fontSize: '0.88rem',
                                fontWeight: 600,
                                textDecoration: task.is_done ? 'line-through' : 'none',
                                color: task.is_done ? 'var(--color-text-muted)' : 'var(--color-text)',
                              }}
                            >
                              {task.title}
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(task)}
                            title="Görevi sil"
                            aria-label={`${task.title} görevini sil`}
                            style={{
                              border: 0,
                              background: 'transparent',
                              color: 'var(--color-text-muted)',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              padding: 2,
                            }}
                          >
                            ✕
                          </button>
                        </div>

                        <div className="flex" style={{ marginTop: 6, flexWrap: 'wrap', gap: 6 }}>
                          {task.subject && <span className="badge">{task.subject}</span>}
                          {isCoachOrAdmin && task.student_name && (
                            <small className="text-muted">{task.student_name}</small>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>

          {/* Seçili Hafta Dışındaki veya Tarihsiz Görevler */}
          {otherTasks.length > 0 && (
            <Card
              title="📌 Diğer Haftalardaki / Tarihsiz Görevler"
              subtitle={`${otherTasks.length} görev`}
            >
              {otherTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex-between"
                  style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}
                >
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(task.is_done)}
                      onChange={() => toggleTask(task)}
                    />
                    <div>
                      <b style={{ textDecoration: task.is_done ? 'line-through' : 'none' }}>
                        {task.title}
                      </b>
                      <div>
                        <small className="text-muted">
                          {task.subject || 'Genel'} ·{' '}
                          {task.due_date ? String(task.due_date).slice(0, 10) : 'Tarihsiz'}
                          {isCoachOrAdmin && task.student_name ? ` · ${task.student_name}` : ''}
                        </small>
                      </div>
                    </div>
                  </label>

                  <div className="flex">
                    <span className={`badge ${task.is_done ? 'badge-success' : 'badge-warning'}`}>
                      {task.is_done ? 'Tamamlandı' : 'Bekliyor'}
                    </span>
                    <Button
                      variant="secondary"
                      onClick={() => setDeleteTarget(task)}
                      style={{ padding: '4px 9px' }}
                    >
                      Sil
                    </Button>
                  </div>
                </div>
              ))}
            </Card>
          )}

          {/* Görev Tamamlama Pasta Grafiği */}
          <Card title="🥧 Görev Tamamlama Durumu" subtitle={`Toplam ${tasks.length} görev`}>
            <TaskPieChart tasks={tasks} />
          </Card>
        </>
      )}

      {/* Yeni Görev Ekleme Modalı */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={isCoachOrAdmin ? '➕ Öğrenciye Görev Ata' : '➕ Yeni Görev Ekle'}
      >
        <form onSubmit={handleCreate}>
          {isCoachOrAdmin && (
            <Input
              label="Öğrenci"
              as="select"
              value={form.student_id}
              onChange={(e) => setForm({ ...form, student_id: e.target.value })}
              required
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </Input>
          )}

          <Input
            label="Görev Başlığı"
            placeholder="ör. Türev 40 soru çöz"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <Input
            label="Ders"
            as="select"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          >
            {SUBJECTS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </Input>

          <Input
            label="Hedef Tarih"
            type="date"
            value={form.due_date}
            onChange={(e) => setForm({ ...form, due_date: e.target.value })}
          />

          <div className="flex" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Vazgeç
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Kaydet
            </Button>
          </div>
        </form>
      </Modal>

      {/* Silme Onay Penceresi */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Görevi sil"
        message={
          deleteTarget
            ? `"${deleteTarget.title}" görevini silmek istediğine emin misin? Bu işlem geri alınamaz.`
            : ''
        }
        confirmText="Evet, sil"
        cancelText="Vazgeç"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDeleteTask}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
