// Sorumlu: Recep — Talep listesi (öğrenci: taleplerim, koç: gelen talepler)
// Sayfa App.jsx'te ProtectedRoute ile korunuyor; burada "giriş yaptın mı?" kontrolü yok.
import { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Loading } from '../../components';
import {
  ConfirmModal,
  REQUEST_STATUS,
  Toast,
  formatDate,
  formatPrice,
  useToast,
} from '../listings/shared';

const TABS = [
  { key: 'pending', label: 'Bekleyen', statuses: ['PENDING'] },
  { key: 'active', label: 'Aktif', statuses: ['APPROVED', 'PAID'] },
  { key: 'past', label: 'Geçmiş', statuses: ['COMPLETED', 'CANCELLED'] },
];

const EMPTY_TEXT = {
  pending: { student: 'Onay bekleyen talebin yok.', coach: 'Onay bekleyen talep yok.' },
  active: { student: 'Aktif koçluğun yok.', coach: 'Aktif öğrencin yok.' },
  past: { student: 'Geçmiş talebin yok.', coach: 'Geçmiş talep yok.' },
};

export default function Requests() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isCoach = hasRole('coach');
  const isStudent = hasRole('student');

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const { toast, showToast, hideToast } = useToast();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/requests');
      setItems(Array.isArray(data) ? data : []);
      setError('');
      return data;
    } catch (err) {
      setError(errorMessage(err, 'Talepler yüklenemedi'));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // İlk açılışta: bekleyen varsa "Bekleyen", yoksa "Aktif" sekmesi
  useEffect(() => {
    load().then((data) => {
      if (tab) return;
      const hasPending = Array.isArray(data) && data.some((r) => r.status === 'PENDING');
      setTab(hasPending ? 'pending' : 'active');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const counts = useMemo(() => {
    const c = {};
    for (const t of TABS) c[t.key] = items.filter((r) => t.statuses.includes(r.status)).length;
    return c;
  }, [items]);

  const activeTab = TABS.find((t) => t.key === tab) || TABS[0];
  const visible = items.filter((r) => activeTab.statuses.includes(r.status));

  const act = async (r, action, okText) => {
    setBusyId(r.id);
    try {
      await api.patch(`/requests/${r.id}/${action}`);
      showToast(okText);
      await load();
    } catch (err) {
      showToast(errorMessage(err, 'İşlem yapılamadı'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const confirmCancel = async () => {
    const r = toCancel;
    await act(r, 'cancel', 'Talep iptal edildi');
    setToCancel(null);
  };

  if (loading) return <Loading />;

  const roleKey = isCoach ? 'coach' : 'student';

  return (
    <div>
      <h2>{isCoach ? '📥 Gelen Talepler' : '📨 Taleplerim'}</h2>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Durum sekmeleri */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {TABS.map((t) => (
          <Button
            key={t.key}
            variant={activeTab.key === t.key ? 'primary' : 'secondary'}
            onClick={() => setTab(t.key)}
          >
            {t.label} ({counts[t.key]})
          </Button>
        ))}
      </div>

      {items.length === 0 ? (
        <Card>
          {isStudent ? (
            <div className="flex-between">
              <span className="text-muted">Henüz talep göndermedin. İlanlar sayfasından bir koça talep gönderebilirsin.</span>
              <Link to="/listings" className="btn btn-primary">Koç bul</Link>
            </div>
          ) : (
            <span className="text-muted">Henüz talep yok. İlanların yayında olduğu sürece öğrenciler talep gönderebilir.</span>
          )}
        </Card>
      ) : visible.length === 0 ? (
        <Card><span className="text-muted">{EMPTY_TEXT[activeTab.key][roleKey]}</span></Card>
      ) : (
        visible.map((r) => {
          const st = REQUEST_STATUS[r.status] || { label: r.status, cls: '' };
          const busy = busyId === r.id;
          const otherId = isCoach ? r.student_id : r.coach_id;
          const otherName = isCoach ? r.student_name : r.coach_name;
          return (
            <Card
              key={r.id}
              title={r.listing_title}
              subtitle={`${isCoach ? 'Öğrenci' : 'Koç'}: ${otherName}`}
              action={<span className={`badge ${st.cls}`}>{st.label}</span>}
            >
              {r.note && <p>“{r.note}”</p>}
              <div className="flex-between">
                <small className="text-muted">
                  {formatPrice(r.listing_price)} · Gönderildi: {formatDate(r.created_at)}
                  {r.updated_at && r.status !== 'PENDING' && <> · Son işlem: {formatDate(r.updated_at)}</>}
                </small>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {isCoach && r.status === 'PENDING' && (
                    <Button variant="accent" loading={busy} onClick={() => act(r, 'approve', 'Talep onaylandı, öğrenciye bildirim gitti')}>
                      Onayla
                    </Button>
                  )}
                  {isCoach && r.status === 'PAID' && (
                    <Button variant="accent" loading={busy} onClick={() => act(r, 'complete', 'Koçluk tamamlandı olarak işaretlendi')}>
                      Tamamlandı yap
                    </Button>
                  )}
                  {isStudent && r.status === 'APPROVED' && (
                    <Button variant="primary" onClick={() => navigate(`/payment/${r.id}`)}>
                      Ödeme yap
                    </Button>
                  )}
                  {r.status !== 'CANCELLED' && (
                    <Button variant="secondary" onClick={() => navigate(`/chat?user=${otherId}`)}>
                      💬 Mesaj Gönder
                    </Button>
                  )}
                  {(r.status === 'PENDING' || r.status === 'APPROVED') && (
                    <Button variant="danger" disabled={busy} onClick={() => setToCancel(r)}>
                      İptal et
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })
      )}

      <ConfirmModal
        open={Boolean(toCancel)}
        title="Talebi iptal et"
        message={toCancel ? `"${toCancel.listing_title}" talebi iptal edilsin mi? Bu işlem geri alınamaz.` : ''}
        confirmText="İptal et"
        cancelText="Vazgeç"
        loading={Boolean(toCancel) && busyId === toCancel?.id}
        onConfirm={confirmCancel}
        onClose={() => setToCancel(null)}
      />

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
