// Sorumlu: Recep — Talep listesi (öğrenci: taleplerim, koç: gelen talepler)
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { Button, Card, Loading } from '../../components';

function getUser() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

const STATUS = {
  PENDING: { label: 'Onay bekliyor', cls: 'badge-warning' },
  APPROVED: { label: 'Onaylandı, ödeme bekliyor', cls: '' },
  PAID: { label: 'Ödendi', cls: 'badge-success' },
  COMPLETED: { label: 'Tamamlandı', cls: 'badge-success' },
  CANCELLED: { label: 'İptal edildi', cls: 'badge-danger' },
};

export default function Requests() {
  const navigate = useNavigate();
  const user = getUser();
  const isCoach = user?.role === 'coach';
  const isStudent = user?.role === 'student';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/requests');
      setItems(data);
    } catch {
      setMessage('Talepler yüklenemedi (giriş yaptın mı?)');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (r, action, okText) => {
    if (action === 'cancel' && !window.confirm('Talep iptal edilsin mi?')) return;
    setBusyId(r.id);
    try {
      await api.patch(`/requests/${r.id}/${action}`);
      setMessage(okText);
      await load();
    } catch (err) {
      setMessage(err.response?.data?.hata || 'İşlem yapılamadı');
    } finally {
      setBusyId(null);
    }
  };

  if (!user) return <p className="text-muted">Talepleri görmek için giriş yapmalısın.</p>;
  if (loading) return <Loading />;

  return (
    <div>
      <h2>{isCoach ? '📥 Gelen Talepler' : '📨 Taleplerim'}</h2>

      {message && (
        <p className="text-muted" onClick={() => setMessage('')} style={{ cursor: 'pointer' }}>
          {message} ✕
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-muted">
          {isStudent ? 'Henüz talep göndermedin. İlanlar sayfasından bir koça talep gönderebilirsin.' : 'Henüz talep yok.'}
        </p>
      ) : (
        items.map((r) => {
          const st = STATUS[r.status] || { label: r.status, cls: '' };
          const busy = busyId === r.id;
          return (
            <Card
              key={r.id}
              title={r.listing_title}
              subtitle={
                isCoach
                  ? `Öğrenci: ${r.student_name}`
                  : `Koç: ${r.coach_name}`
              }
              action={<span className={`badge ${st.cls}`}>{st.label}</span>}
            >
              {r.note && <p>“{r.note}”</p>}
              <div className="flex-between">
                <small className="text-muted">
                  {Number(r.listing_price).toLocaleString('tr-TR')} ₺ · {String(r.created_at).slice(0, 10)}
                </small>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {isCoach && r.status === 'PENDING' && (
                    <Button variant="accent" loading={busy} onClick={() => act(r, 'approve', 'Talep onaylandı')}>
                      Onayla
                    </Button>
                  )}
                  {isCoach && r.status === 'PAID' && (
                    <Button variant="accent" loading={busy} onClick={() => act(r, 'complete', 'Talep tamamlandı')}>
                      Tamamlandı yap
                    </Button>
                  )}
                  {isStudent && r.status === 'APPROVED' && (
                    <Button variant="primary" onClick={() => navigate(`/payment/${r.id}`)}>
                      Ödeme yap
                    </Button>
                  )}
                  {(r.status === 'PENDING' || r.status === 'APPROVED') && (
                    <Button variant="danger" loading={busy} onClick={() => act(r, 'cancel', 'Talep iptal edildi')}>
                      İptal et
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}